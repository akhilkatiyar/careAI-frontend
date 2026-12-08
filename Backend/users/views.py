"""Views for OTP request/verify, email auth, and onboarding skin profile persistence."""

from django.conf import settings
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import OTPChallenge, User, UserSkinProfile
from .serializers import (
    AccountProfileUpdateSerializer,
    EmailContinueSerializer,
    LoginSerializer,
    OTPRequestSerializer,
    OTPVerifySerializer,
    SignupSerializer,
    SocialAuthSerializer,
    UserSerializer,
    UserSkinProfileSerializer,
)


def _issue_tokens_for_user(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


def _upsert_skin_profile(user: User, onboarding_data: dict | None) -> UserSkinProfile:
    profile, _ = UserSkinProfile.objects.get_or_create(user=user)
    if onboarding_data:
        for field, value in onboarding_data.items():
            setattr(profile, field, value)
        profile.save()
    return profile


class OTPRequestView(APIView):
    """Requests a short-lived OTP for phone or email login."""

    permission_classes = [permissions.AllowAny]
    serializer_class = OTPRequestSerializer

    def post(self, request):
        serializer = OTPRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        channel = data["channel"]
        if channel == "phone":
            target = f"{data.get('country_code', '+91')}{data['phone_number']}"
        else:
            target = data["email"]

        code = getattr(settings, "DEV_OTP_FIXED_CODE", "123456") if settings.DEBUG else "123456"
        challenge = OTPChallenge.objects.create(
            channel=channel,
            target=target,
            code=code,
            expires_at=OTPChallenge.default_expiry(),
        )

        payload = {
            "message": f"OTP sent to {target}.",
            "channel": channel,
            "target": target,
            "expires_in_seconds": 600,
        }
        if settings.DEBUG:
            payload["dev_otp"] = challenge.code
        return Response(payload, status=status.HTTP_200_OK)


class OTPVerifyView(APIView):
    """Verifies an OTP challenge, creates/loads user + skin profile, and returns JWT tokens."""

    permission_classes = [permissions.AllowAny]
    serializer_class = OTPVerifySerializer

    def post(self, request):
        serializer = OTPVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        channel = data["channel"]
        country_code = data.get("country_code", "+91")
        if channel == "phone":
            target = f"{country_code}{data['phone_number']}"
        else:
            target = data["email"]

        challenge = (
            OTPChallenge.objects.filter(
                channel=channel,
                target=target,
                verified_at__isnull=True,
            )
            .order_by("-created_at")
            .first()
        )
        if not challenge:
            return Response(
                {"detail": "No active OTP request found. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if challenge.is_expired:
            return Response(
                {"detail": "OTP has expired. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        challenge.attempts += 1
        if challenge.code != data["otp"]:
            challenge.save(update_fields=["attempts"])
            return Response(
                {"detail": "Invalid OTP code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        challenge.verified_at = timezone.now()
        challenge.save(update_fields=["attempts", "verified_at"])

        if channel == "phone":
            user, _ = User.objects.get_or_create(
                phone_number=data["phone_number"],
                defaults={
                    "country_code": country_code,
                    "auth_provider": User.AuthProvider.PHONE,
                },
            )
        else:
            user, _ = User.objects.get_or_create(
                email=data["email"],
                defaults={"auth_provider": User.AuthProvider.EMAIL},
            )

        _upsert_skin_profile(user, data.get("onboarding"))
        tokens = _issue_tokens_for_user(user)
        return Response(
            {
                **tokens,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class EmailContinueView(APIView):
    """Handles 'Continue with Email' from AuthScreen (dev-friendly JWT sign-in or OTP)."""

    permission_classes = [permissions.AllowAny]
    serializer_class = EmailContinueSerializer

    def post(self, request):
        serializer = EmailContinueSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        email = data["email"].strip().lower()

        if not getattr(settings, "ALLOW_DEV_INSTANT_AUTH", True):
            code = getattr(settings, "DEV_OTP_FIXED_CODE", "123456")
            OTPChallenge.objects.create(
                channel=OTPChallenge.Channel.EMAIL,
                target=email,
                code=code,
                expires_at=OTPChallenge.default_expiry(),
            )
            return Response(
                {
                    "requires_otp": True,
                    "message": f"Verification code sent to {email}.",
                    "email": email,
                },
                status=status.HTTP_200_OK,
            )

        user, _ = User.objects.get_or_create(
            email=email,
            defaults={
                "full_name": data.get("full_name", ""),
                "auth_provider": User.AuthProvider.EMAIL,
            },
        )
        _upsert_skin_profile(user, data.get("onboarding"))
        tokens = _issue_tokens_for_user(user)
        return Response(
            {
                "requires_otp": False,
                **tokens,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class SkinProfileView(generics.RetrieveUpdateAPIView):
    """Retrieve or update the authenticated user's onboarding skin profile."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSkinProfileSerializer

    def get_object(self):
        profile, _ = UserSkinProfile.objects.get_or_create(user=self.request.user)
        return profile


class MeView(generics.RetrieveAPIView):
    """Return the authenticated user and their linked skin profile."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        UserSkinProfile.objects.get_or_create(user=self.request.user)
        return self.request.user


class AccountProfileView(APIView):
    """Read or update the authenticated account and onboarding profile."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        UserSkinProfile.objects.get_or_create(user=request.user)
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        account_serializer = AccountProfileUpdateSerializer(data=request.data, partial=True)
        account_serializer.is_valid(raise_exception=True)
        data = account_serializer.validated_data

        if "full_name" in data:
            request.user.full_name = data["full_name"]
            request.user.save(update_fields=["full_name", "updated_at"])

        profile = UserSkinProfile.objects.get_or_create(user=request.user)[0]
        if "skin_profile" in data:
            profile_serializer = UserSkinProfileSerializer(
                profile, data=data["skin_profile"], partial=True
            )
            profile_serializer.is_valid(raise_exception=True)
            profile_serializer.save()

        return Response(UserSerializer(request.user).data)


class SignupView(APIView):
    """Register a new user with email + password and save onboarding gender & age."""

    permission_classes = [permissions.AllowAny]
    serializer_class = SignupSerializer

    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = User.objects.create_user(
            email=data["email"],
            password=data["password"],
            full_name=data.get("full_name", ""),
            auth_provider=User.AuthProvider.EMAIL,
        )
        _upsert_skin_profile(user, data.get("onboarding"))
        tokens = _issue_tokens_for_user(user)
        return Response(
            {
                **tokens,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    """Authenticate an existing user with email + password and return JWT + skin profile."""

    permission_classes = [permissions.AllowAny]
    serializer_class = LoginSerializer

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = User.objects.filter(email__iexact=data["email"]).first()
        if not user or not user.check_password(data["password"]):
            return Response(
                {"detail": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if not user.is_active:
            return Response(
                {"detail": "This account is inactive."},
                status=status.HTTP_403_FORBIDDEN,
            )

        UserSkinProfile.objects.get_or_create(user=user)
        tokens = _issue_tokens_for_user(user)
        return Response(
            {
                **tokens,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class SocialAuthView(APIView):
    """Authenticate via Google or Apple and persist onboarding skin profile."""

    permission_classes = [permissions.AllowAny]
    serializer_class = SocialAuthSerializer

    def post(self, request):
        serializer = SocialAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        provider = data["provider"]
        email = (data.get("email") or "").strip().lower()
        if not email:
            # Deterministic fallback email when only a token is passed in local dev
            if not getattr(settings, "ALLOW_DEV_INSTANT_AUTH", True):
                return Response(
                    {"detail": "Verified email from provider token is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            token_slug = data["id_token"][:12].lower() or "user"
            email = f"{provider}.{token_slug}@glowmate.local"

        user, _ = User.objects.get_or_create(
            email=email,
            defaults={
                "full_name": data.get("full_name", ""),
                "auth_provider": provider,
            },
        )
        _upsert_skin_profile(user, data.get("onboarding"))
        tokens = _issue_tokens_for_user(user)
        return Response(
            {
                **tokens,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
