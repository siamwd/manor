from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Profile
from .roles import user_permissions


class UserSerializer(serializers.ModelSerializer):
    phone = serializers.SerializerMethodField()
    name = serializers.SerializerMethodField()
    role_name = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "name",
            "email",
            "phone",
            "is_staff",
            "is_superuser",
            "role_name",
            "permissions",
            "date_joined",
        ]

    def get_phone(self, obj):
        profile = getattr(obj, "profile", None)
        return profile.phone if profile else None

    def get_role_name(self, obj):
        role = getattr(getattr(obj, "profile", None), "role", None)
        return role.name if role and obj.is_staff else None

    def get_permissions(self, obj):
        return user_permissions(obj)

    def get_name(self, obj):
        return obj.get_full_name() or obj.username


class RegistrationSerializer(serializers.ModelSerializer):
    phone = serializers.CharField(max_length=15, required=True, write_only=True)
    first_name = serializers.CharField(max_length=100, required=True)
    username = serializers.CharField(max_length=150, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["username", "first_name", "last_name", "email", "phone", "password"]
        extra_kwargs = {
            "password": {"write_only": True},
            "email": {"required": True},
            "last_name": {"required": False, "allow_blank": True},
        }

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_phone(self, value):
        value = value.strip()
        if Profile.objects.filter(phone=value).exists():
            raise serializers.ValidationError("An account with this phone number already exists.")
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        phone = validated_data.pop("phone")
        username = (validated_data.get("username") or "").strip() or validated_data["email"].split("@")[0]
        base, n = username, 1
        while User.objects.filter(username=username).exists():
            n += 1
            username = f"{base}{n}"
        user = User.objects.create_user(
            username=username,
            first_name=validated_data["first_name"],
            last_name=validated_data.get("last_name", ""),
            email=validated_data["email"],
            password=validated_data["password"],
        )
        Profile.objects.create(user=user, phone=phone)
        return user


class LoginSerializer(serializers.Serializer):
    # Phone, email or username.
    identifier = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(max_length=50, required=False, allow_blank=True)
    password = serializers.CharField(required=True, trim_whitespace=False)

    def validate(self, attrs):
        ident = (attrs.get("identifier") or attrs.get("phone") or "").strip()
        if not ident:
            raise serializers.ValidationError({"identifier": "Enter your phone, email or username."})
        attrs["identifier"] = ident
        return attrs


class ProfileUpdateSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    email = serializers.EmailField(required=False)
    phone = serializers.CharField(max_length=15, required=False, allow_blank=True)

    def validate_email(self, value):
        user = self.context["request"].user
        if User.objects.filter(email__iexact=value).exclude(pk=user.pk).exists():
            raise serializers.ValidationError("This email is used by another account.")
        return value

    def validate_phone(self, value):
        user = self.context["request"].user
        if value and Profile.objects.filter(phone=value).exclude(user=user).exists():
            raise serializers.ValidationError("This phone is used by another account.")
        return value


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(trim_whitespace=False, allow_blank=True, required=False, default="")
    new_password = serializers.CharField(trim_whitespace=False)

    def validate_new_password(self, value):
        validate_password(value, self.context["request"].user)
        return value
