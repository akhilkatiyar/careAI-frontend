from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import OTPChallenge, UserSkinProfile


class AuthAndSkinProfileTests(APITestCase):
    def test_phone_otp_auth_and_onboarding_profile(self):
        req_url = reverse("otp-request")
        res = self.client.post(
            req_url,
            {"channel": "phone", "country_code": "+91", "phone_number": "9876543210"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        otp = OTPChallenge.objects.latest("created_at").code

        verify_url = reverse("otp-verify")
        verify_res = self.client.post(
            verify_url,
            {
                "channel": "phone",
                "country_code": "+91",
                "phone_number": "9876543210",
                "otp": otp,
                "onboarding": {
                    "gender": "female",
                    "age": 26,
                    "skin_type": "sensitive",
                    "routine": "basic",
                    "sun_exposure": "30_min_1_hour",
                },
            },
            format="json",
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", verify_res.data)
        token = verify_res.data["access"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        profile_res = self.client.get(reverse("skin-profile"))
        self.assertEqual(profile_res.status_code, status.HTTP_200_OK)
        self.assertEqual(profile_res.data["skin_type"], "sensitive")
        self.assertEqual(profile_res.data["age"], 26)

        patch_res = self.client.patch(
            reverse("skin-profile"),
            {"skin_type": "combination", "routine": "regular"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(
            UserSkinProfile.objects.first().skin_type,
            "combination",
        )

        me_res = self.client.get(reverse("auth-me"))
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["skin_profile"]["skin_type"], "combination")

    def test_social_auth_creates_user_and_profile(self):
        res = self.client.post(
            reverse("social-auth"),
            {
                "provider": "google",
                "email": "socialglow@example.com",
                "full_name": "Glow User",
                "onboarding": {
                    "gender": "female",
                    "age": 24,
                    "skin_type": "dry",
                    "routine": "basic",
                    "sun_exposure": "1_3_hours",
                },
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertEqual(res.data["user"]["auth_provider"], "google")
        self.assertEqual(res.data["user"]["skin_profile"]["skin_type"], "dry")

    def test_email_password_signup_saves_gender_and_age_then_login(self):
        signup_res = self.client.post(
            reverse("auth-signup"),
            {
                "email": "newuser@example.com",
                "password": "StrongPassword123",
                "onboarding": {
                    "gender": "female",
                    "age": 29,
                },
            },
            format="json",
        )
        self.assertEqual(signup_res.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", signup_res.data)
        self.assertEqual(signup_res.data["user"]["skin_profile"]["gender"], "female")
        self.assertEqual(signup_res.data["user"]["skin_profile"]["age"], 29)

        # Wrong password rejected
        bad_login = self.client.post(
            reverse("auth-login"),
            {"email": "newuser@example.com", "password": "WrongPassword"},
            format="json",
        )
        self.assertEqual(bad_login.status_code, status.HTTP_401_UNAUTHORIZED)

        # Valid login returns saved gender & age
        login_res = self.client.post(
            reverse("auth-login"),
            {"email": "newuser@example.com", "password": "StrongPassword123"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_res.data)
        self.assertEqual(login_res.data["user"]["skin_profile"]["gender"], "female")
        self.assertEqual(login_res.data["user"]["skin_profile"]["age"], 29)

    def test_email_continue_creates_user_and_tokens(self):
        res = self.client.post(
            reverse("email-continue"),
            {
                "email": "glow@example.com",
                "onboarding": {
                    "gender": "male",
                    "age": 28,
                    "skin_type": "oily",
                    "routine": "none",
                    "sun_exposure": "less_than_30",
                },
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertEqual(res.data["user"]["skin_profile"]["skin_type"], "oily")
