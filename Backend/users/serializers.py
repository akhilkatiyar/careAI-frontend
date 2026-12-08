"""Serializers for user auth, OTP challenges, and onboarding skin profiles."""

from rest_framework import serializers

from .models import User, UserSkinProfile


class UserSkinProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserSkinProfile
        fields = [
            "id",
            "gender",
            "age",
            "skin_type",
            "routine",
            "sun_exposure",
            "skin_concerns",
            "ingredient_sensitivities",
            "skincare_goals",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]


class UserSerializer(serializers.ModelSerializer):
    skin_profile = UserSkinProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "country_code",
            "phone_number",
            "full_name",
            "auth_provider",
            "skin_profile",
            "created_at",
        ]
        read_only_fields = ["id", "auth_provider", "created_at"]


class AccountProfileUpdateSerializer(serializers.Serializer):
    """Update the account name and the existing onboarding profile together."""

    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    skin_profile = UserSkinProfileSerializer(required=False)


class OTPRequestSerializer(serializers.Serializer):
    channel = serializers.ChoiceField(choices=["phone", "email"], default="phone")
    country_code = serializers.CharField(max_length=8, default="+91", required=False)
    phone_number = serializers.CharField(max_length=20, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)

    def validate(self, attrs):
        channel = attrs.get("channel", "phone")
        if channel == "phone":
            digits = "".join(ch for ch in (attrs.get("phone_number") or "") if ch.isdigit())
            if len(digits) < 8 or len(digits) > 13:
                raise serializers.ValidationError({"phone_number": "Enter a valid mobile number (8-13 digits)."})
            attrs["phone_number"] = digits
        else:
            email = (attrs.get("email") or "").strip().lower()
            if not email:
                raise serializers.ValidationError({"email": "Email is required for email OTP."})
            attrs["email"] = email
        return attrs


class OTPVerifySerializer(serializers.Serializer):
    channel = serializers.ChoiceField(choices=["phone", "email"], default="phone")
    country_code = serializers.CharField(max_length=8, default="+91", required=False)
    phone_number = serializers.CharField(max_length=20, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    otp = serializers.CharField(max_length=10)
    # Optional onboarding snapshot passed right from AuthScreen
    onboarding = UserSkinProfileSerializer(required=False)

    def validate(self, attrs):
        channel = attrs.get("channel", "phone")
        if channel == "phone":
            digits = "".join(ch for ch in (attrs.get("phone_number") or "") if ch.isdigit())
            if len(digits) < 8 or len(digits) > 13:
                raise serializers.ValidationError({"phone_number": "Enter a valid mobile number."})
            attrs["phone_number"] = digits
        else:
            email = (attrs.get("email") or "").strip().lower()
            if not email:
                raise serializers.ValidationError({"email": "Email is required."})
            attrs["email"] = email
        return attrs


class EmailContinueSerializer(serializers.Serializer):
    email = serializers.EmailField()
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    onboarding = UserSkinProfileSerializer(required=False)


class SignupSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6, max_length=128)
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")
    onboarding = UserSkinProfileSerializer(required=False)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists. Please log in.")
        return normalized


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate_email(self, value):
        return value.strip().lower()


class SocialAuthSerializer(serializers.Serializer):
    provider = serializers.ChoiceField(choices=["google", "apple"])
    id_token = serializers.CharField(required=False, allow_blank=True, default="")
    email = serializers.EmailField(required=False, allow_blank=True)
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")
    onboarding = UserSkinProfileSerializer(required=False)

    def validate(self, attrs):
        if not attrs.get("email") and not attrs.get("id_token"):
            raise serializers.ValidationError(
                "Provide either 'email' (dev mode) or 'id_token' from the social provider."
            )
        return attrs
