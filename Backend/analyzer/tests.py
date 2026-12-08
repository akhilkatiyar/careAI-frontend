import io

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from catalog.models import Product
from users.models import User


def _make_test_image(filename="label.jpg", size=(480, 480)) -> SimpleUploadedFile:
    buf = io.BytesIO()
    img = Image.new("RGB", size, color=(235, 240, 245))
    img.save(buf, format="JPEG")
    buf.seek(0)
    return SimpleUploadedFile(filename, buf.read(), content_type="image/jpeg")


class AnalyzerAPITests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_skincare_data")
        cls.user = User.objects.create_user(
            email="scanner@example.com",
            password="ScanPassword123",
        )

    def test_scan_and_upload_require_authentication(self):
        img_file = _make_test_image("unauth.jpg")
        scan_res = self.client.post(
            reverse("scan-product"),
            {"ingredients_image": img_file},
            format="multipart",
        )
        self.assertEqual(scan_res.status_code, status.HTTP_401_UNAUTHORIZED)

        validate_res = self.client.post(
            reverse("validate-image"),
            {"image": _make_test_image("unauth_val.jpg")},
            format="multipart",
        )
        self.assertEqual(validate_res.status_code, status.HTTP_401_UNAUTHORIZED)

        verify_res = self.client.post(
            reverse("verify-ingredients"),
            {"ingredient_list": "Aqua, Glycerin"},
            format="json",
        )
        self.assertEqual(verify_res.status_code, status.HTTP_401_UNAUTHORIZED)

        cerave = Product.objects.get(brand="CeraVe")
        analysis_res = self.client.get(
            reverse("product-analysis", kwargs={"pk": cerave.id})
        )
        self.assertEqual(analysis_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_front_label_only_requires_back_label_and_never_invents_ingredients(self):
        self.client.force_authenticate(user=self.user)
        img_file = _make_test_image("unknown_front.jpg")
        res = self.client.post(
            reverse("scan-product"),
            {"image": img_file, "image_side": "front", "brand": "Unknown"},
            format="multipart",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["scan"]["status"], "pending_back_label")
        self.assertIn("back label", res.data["scan"]["message"].lower())
        self.assertIsNone(res.data["report"])

    def test_scan_with_ingredient_text_and_verify_ingredients(self):
        self.client.force_authenticate(user=self.user)
        scan_res = self.client.post(
            reverse("scan-product"),
            {
                "brand": "TestLab",
                "product_name": "Barrier Lotion",
                "category": "Moisturizer",
                "ingredient_text": "Aqua, Glycerin, Ceramide NP, Niacinamide, Parfum",
                "auto_analyze": False,
            },
            format="json",
        )
        self.assertEqual(scan_res.status_code, status.HTTP_200_OK)
        scan_id = scan_res.data["scan"]["id"]
        self.assertEqual(scan_res.data["scan"]["status"], "needs_verification")
        self.assertEqual(len(scan_res.data["scan"]["extracted_ingredients"]), 5)

        verify_res = self.client.post(
            reverse("verify-ingredients"),
            {
                "scan_id": scan_id,
                "brand": "TestLab",
                "product_name": "Barrier Lotion",
                "category": "Moisturizer",
                "ingredient_list": "Aqua, Glycerin, Ceramide NP, Niacinamide, Parfum",
                "skin_type": "sensitive",
            },
            format="json",
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        report = verify_res.data["report"]
        self.assertIn("analysis", report)
        self.assertGreater(report["analysis"]["rating"], 0)
        self.assertGreater(report["analysis"]["concern_score"], 0)
        self.assertEqual(report["skin_compatibility"]["sensitive"], "Use with caution")
        self.assertIn("Sensitive", report["caution_skin_types"])
        self.assertNotIn("Overall formula rating", report["summary"])
        self.assertIn("not medical diagnosis", report["disclaimer"].lower())
        self.assertGreaterEqual(len(report["beneficialIngredients"]), 3)
        self.assertEqual(len(report["cautionIngredients"]), 1)

    def test_scan_with_extracted_ingredients_auto_analyzes_immediately(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.post(
            reverse("scan-product"),
            {
                "brand": "Simple",
                "product_name": "Simple Facewash",
                "category": "Cleanser",
                "ingredient_text": (
                    "AQUA, COCAMIDOPROPYL BETAINE, PROPYLENE GLYCOL, "
                    "PANTHENOL, GLYCERIN, IODOPROPYNYL BUTYLCARBAMATE, "
                    "PHENOXYETHANOL, TOCOPHERYL ACETATE, CITRIC ACID"
                ),
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["scan"]["status"], "analyzed")
        self.assertIsNotNone(res.data["report"])
        self.assertGreaterEqual(len(res.data["report"]["beneficialIngredients"]), 3)
        self.assertGreater(res.data["report"]["analysis"]["rating_out_of_100"], 0)

    def test_barcode_scan_and_compare_products(self):
        self.client.force_authenticate(user=self.user)
        cerave = Product.objects.get(brand="CeraVe")
        dot_key = Product.objects.get(brand="Dot & Key")

        scan_res = self.client.post(
            reverse("scan-product"),
            {"barcode": cerave.barcode},
            format="json",
        )
        self.assertEqual(scan_res.status_code, status.HTTP_200_OK)
        self.assertEqual(scan_res.data["scan"]["status"], "analyzed")
        self.assertEqual(scan_res.data["report"]["product"]["brand"], "CeraVe")

        cmp_res = self.client.post(
            reverse("compare-products"),
            {
                "product_ids": [str(cerave.id), str(dot_key.id)],
                "skin_type": "dry",
            },
            format="json",
        )
        self.assertEqual(cmp_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(cmp_res.data["products"]), 2)
        self.assertIn("Glycerin", cmp_res.data["shared_beneficial_ingredients"])

    def test_validate_image_endpoint_checks_resolution_and_lighting(self):
        self.client.force_authenticate(user=self.user)
        good_img = _make_test_image("good.jpg", size=(640, 640))
        res = self.client.post(
            reverse("validate-image"),
            {"image": good_img},
            format="multipart",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["valid"])
        self.assertEqual(res.data["metrics"]["width"], 640)

        tiny_img = _make_test_image("tiny.jpg", size=(100, 100))
        bad_res = self.client.post(
            reverse("validate-image"),
            {"image": tiny_img},
            format="multipart",
        )
        self.assertEqual(bad_res.status_code, status.HTTP_200_OK)
        self.assertFalse(bad_res.data["valid"])

    def test_dual_photo_scan_with_ingredients_and_barcode_images(self):
        self.client.force_authenticate(user=self.user)
        ing_img = _make_test_image("ingredients_back.jpg", size=(640, 640))
        barcode_img = _make_test_image("barcode_3337875597395.jpg", size=(640, 640))
        res = self.client.post(
            reverse("scan-product"),
            {
                "ingredients_image": ing_img,
                "barcode_image": barcode_img,
            },
            format="multipart",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["scan"]["status"], "analyzed")
        self.assertEqual(res.data["scan"]["barcode"], "3337875597395")
        self.assertEqual(res.data["report"]["product"]["brand"], "CeraVe")

        # Verify scan history stores and returns the report for review
        history_res = self.client.get(reverse("scan-list"))
        self.assertEqual(history_res.status_code, status.HTTP_200_OK)
        self.assertEqual(history_res.data["count"], 1)
        entry = history_res.data["results"][0]
        self.assertEqual(entry["extracted_brand"], "CeraVe")
        self.assertIsNotNone(entry["rating_out_of_100"])
        self.assertIsNotNone(entry["report"])
        self.assertEqual(entry["report"]["product"]["brand"], "CeraVe")
        self.assertIsNotNone(entry["ingredients_image_url"])
