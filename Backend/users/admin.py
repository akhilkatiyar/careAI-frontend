from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import OTPChallenge, User, UserSkinProfile


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("id", "email", "country_code", "phone_number", "auth_provider", "is_staff", "created_at")
    list_filter = ("auth_provider", "is_staff", "is_active")
    search_fields = ("email", "phone_number", "full_name")
    ordering = ("-created_at",)
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Profile", {"fields": ("full_name", "country_code", "phone_number", "auth_provider")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
    )
    add_fieldsets = (
        (None, {"classes": ("wide",), "fields": ("email", "password1", "password2")}),
    )


@admin.register(OTPChallenge)
class OTPChallengeAdmin(admin.ModelAdmin):
    list_display = ("channel", "target", "code", "expires_at", "verified_at", "attempts")
    list_filter = ("channel",)
    search_fields = ("target",)


@admin.register(UserSkinProfile)
class UserSkinProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "gender", "age", "skin_type", "routine", "sun_exposure", "updated_at")
    list_filter = ("skin_type", "routine", "sun_exposure", "gender")
    search_fields = ("user__email", "user__phone_number")
