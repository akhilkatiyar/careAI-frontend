"""User authentication, OTP challenges, and onboarding skin profile models."""

import uuid
from datetime import timedelta

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    """Custom manager supporting phone-based and email-based user accounts."""

    def create_user(self, email=None, phone_number=None, password=None, **extra_fields):
        if not email and not phone_number:
            raise ValueError("Either email or phone_number must be provided.")

        normalized_email = self.normalize_email(email) if email else None
        user = self.model(
            email=normalized_email,
            phone_number=phone_number,
            **extra_fields,
        )
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("auth_provider", User.AuthProvider.EMAIL)
        if not password:
            raise ValueError("Superusers must have a password.")
        return self.create_user(email=email, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Custom GlowMate user supporting mobile OTP, email, and social auth."""

    class AuthProvider(models.TextChoices):
        PHONE = "phone", "Phone OTP"
        EMAIL = "email", "Email"
        GOOGLE = "google", "Google"
        APPLE = "apple", "Apple"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, null=True, blank=True)
    country_code = models.CharField(max_length=8, default="+91")
    phone_number = models.CharField(max_length=20, unique=True, null=True, blank=True)
    full_name = models.CharField(max_length=150, blank=True)
    auth_provider = models.CharField(
        max_length=20,
        choices=AuthProvider.choices,
        default=AuthProvider.PHONE,
    )
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.email or f"{self.country_code}{self.phone_number}" or str(self.id)


class OTPChallenge(models.Model):
    """Stores short-lived OTP verification codes for mobile or email sign-in."""

    class Channel(models.TextChoices):
        PHONE = "phone", "Phone"
        EMAIL = "email", "Email"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    channel = models.CharField(max_length=12, choices=Channel.choices)
    target = models.CharField(max_length=255, db_index=True)
    code = models.CharField(max_length=10)
    expires_at = models.DateTimeField()
    verified_at = models.DateTimeField(null=True, blank=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def is_expired(self):
        return timezone.now() > self.expires_at

    @classmethod
    def default_expiry(cls):
        return timezone.now() + timedelta(minutes=10)

    def __str__(self):
        return f"OTP({self.channel}:{self.target})"


class UserSkinProfile(models.Model):
    """Stores the onboarding questionnaire answers used to personalize product ratings."""

    class Gender(models.TextChoices):
        MALE = "male", "Male"
        FEMALE = "female", "Female"
        OTHER = "other", "Prefer not to say"

    class SkinType(models.TextChoices):
        OILY = "oily", "Oily"
        DRY = "dry", "Dry"
        COMBINATION = "combination", "Combination"
        NORMAL = "normal", "Normal"
        SENSITIVE = "sensitive", "Sensitive"
        ACNE_PRONE = "acne_prone", "Acne-prone"
        NOT_SURE = "not_sure", "Not sure"

    class RoutineLevel(models.TextChoices):
        NONE = "none", "I don't use skincare"
        BASIC = "basic", "Basic"
        REGULAR = "regular", "Regular"
        ADVANCED = "advanced", "Advanced"

    class SunExposure(models.TextChoices):
        LESS_THAN_30 = "less_than_30", "Less than 30 min/day"
        MIN_30_TO_1_HOUR = "30_min_1_hour", "30 min - 1 hour"
        HOURS_1_TO_3 = "1_3_hours", "1 - 3 hours"
        HOURS_3_PLUS = "3_plus_hours", "3+ hours"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="skin_profile",
    )
    gender = models.CharField(
        max_length=20,
        choices=Gender.choices,
        null=True,
        blank=True,
    )
    age = models.PositiveSmallIntegerField(
        default=28,
        validators=[MinValueValidator(13), MaxValueValidator(110)],
    )
    skin_type = models.CharField(
        max_length=24,
        choices=SkinType.choices,
        default=SkinType.OILY,
    )
    routine = models.CharField(
        max_length=20,
        choices=RoutineLevel.choices,
        default=RoutineLevel.NONE,
    )
    sun_exposure = models.CharField(
        max_length=24,
        choices=SunExposure.choices,
        default=SunExposure.LESS_THAN_30,
    )
    skin_concerns = models.JSONField(default=list, blank=True)
    ingredient_sensitivities = models.JSONField(default=list, blank=True)
    skincare_goals = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"SkinProfile({self.user}, {self.skin_type})"
