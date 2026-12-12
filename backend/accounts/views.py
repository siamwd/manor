from django.conf import settings
from django.contrib.auth.models import User
from django.db.models import Q
from django.shortcuts import redirect
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Profile
from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegistrationSerializer,
    UserSerializer,
)


def auth_payload(user):
    refresh = RefreshToken.for_user(user)
    return {
        "user": UserSerializer(user).data,
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


class RegistrationViewset(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegistrationSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(auth_payload(user), status=status.HTTP_201_CREATED)


class LoginViewset(generics.CreateAPIView):
    serializer_class = LoginSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ident = serializer.validated_data["identifier"]
        password = serializer.validated_data["password"]

        user = (
            User.objects.filter(
                Q(profile__phone=ident) | Q(email__iexact=ident) | Q(username__iexact=ident)
            )
            .distinct()
            .first()
        )
        if not user or not user.check_password(password):
            return Response(
                {"error": "Incorrect login details. Please try again."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not user.is_active:
            return Response(
                {"error": "This account has been disabled."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(auth_payload(user))


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = request.user
        for field in ("first_name", "last_name", "email"):
            if field in data:
                setattr(user, field, data[field])
        user.save()
        if "phone" in data:
            profile, _ = Profile.objects.get_or_create(user=user)
            profile.phone = data["phone"] or None
            profile.save()
        return Response(UserSerializer(user).data)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = request.user
        if user.has_usable_password() and not user.check_password(
            serializer.validated_data["old_password"]
        ):
            return Response(
                {"old_password": ["Your current password is incorrect."]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.set_password(serializer.validated_data["new_password"])
        user.save()
        return Response({"detail": "Password updated."})


# =========================================================
# GOOGLE LOGIN
# =========================================================

SCOPE = [
    "https://www.googleapis.com/auth/userinfo.profile",
    "https://www.googleapis.com/auth/userinfo.email",
    "openid",
]


def _flow(state=None):
    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uris": [settings.GOOGLE_REDIRECT_URI],
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        },
        scopes=SCOPE,
        state=state,
    )
    flow.redirect_uri = settings.GOOGLE_REDIRECT_URI
    return flow


def google_login(request):
    flow = _flow()
    authorization_url, state = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
    )
    request.session["google_oauth_state"] = state
    request.session["google_code_verifier"] = flow.code_verifier
    request.session.save()
    return redirect(authorization_url)


def google_callback(request):
    login_url = f"{settings.FRONTEND_URL}/login"
    saved_state = request.session.get("google_oauth_state")
    if not saved_state:
        return redirect(f"{login_url}?error=google_state_missing")
    if saved_state != request.GET.get("state"):
        return redirect(f"{login_url}?error=google_state_mismatch")

    try:
        flow = _flow(state=saved_state)
        flow.code_verifier = request.session.get("google_code_verifier")
        flow.fetch_token(authorization_response=request.build_absolute_uri())
        service = build("oauth2", "v2", credentials=flow.credentials)
        user_info = service.userinfo().get().execute()
    except Exception:
        return redirect(f"{login_url}?error=google_failed")

    email = user_info.get("email")
    if not email:
        return redirect(f"{login_url}?error=no_google_email")

    user = User.objects.filter(email__iexact=email).first()
    if not user:
        base = username = email.split("@")[0]
        n = 1
        while User.objects.filter(username=username).exists():
            n += 1
            username = f"{base}{n}"
        user = User.objects.create_user(
            username=username,
            email=email,
            first_name=user_info.get("given_name", ""),
            last_name=user_info.get("family_name", ""),
        )
        user.set_unusable_password()
        user.save()

    Profile.objects.get_or_create(user=user)
    request.session.pop("google_oauth_state", None)
    request.session.pop("google_code_verifier", None)
    request.session.save()

    refresh = RefreshToken.for_user(user)
    return redirect(
        f"{settings.FRONTEND_URL}/auth/callback"
        f"?access={refresh.access_token}&refresh={refresh}"
    )
