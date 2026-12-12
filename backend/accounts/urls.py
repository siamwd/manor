from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    LoginViewset,
    MeView,
    RegistrationViewset,
    google_callback,
    google_login,
)

urlpatterns = [
    path("login/", LoginViewset.as_view(), name="login"),
    path("register/", RegistrationViewset.as_view(), name="register"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", MeView.as_view(), name="me"),
    path("change-password/", ChangePasswordView.as_view(), name="change_password"),
    path("google/login/", google_login, name="google_login"),
    path("google/callback/", google_callback, name="google_callback"),
]
