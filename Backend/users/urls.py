from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    EmailContinueView,
    LoginView,
    MeView,
    OTPRequestView,
    OTPVerifyView,
    AccountProfileView,
    SignupView,
    SkinProfileView,
    SocialAuthView,
)

urlpatterns = [
    path("auth/signup/", SignupView.as_view(), name="auth-signup"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/otp/request/", OTPRequestView.as_view(), name="otp-request"),
    path("auth/otp/verify/", OTPVerifyView.as_view(), name="otp-verify"),
    path("auth/email/", EmailContinueView.as_view(), name="email-continue"),
    path("auth/social/", SocialAuthView.as_view(), name="social-auth"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("auth/profile/", AccountProfileView.as_view(), name="auth-profile"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("profile/skin/", SkinProfileView.as_view(), name="skin-profile"),
]
