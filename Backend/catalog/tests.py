from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from users.models import User
from .models import Ingredient, Product


class CatalogAPITests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_skincare_data")

    def test_list_and_search_products_and_ingredients(self):
        prod_res = self.client.get(reverse("product-list"), {"q": "CeraVe"})
        self.assertEqual(prod_res.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(prod_res.data["count"], 1)

        cerave = Product.objects.get(brand="CeraVe")
        detail_res = self.client.get(reverse("product-detail", kwargs={"pk": cerave.id}))
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertGreater(len(detail_res.data["ingredients"]), 3)

        ing_res = self.client.get(reverse("ingredient-list"), {"q": "Niacinamide"})
        self.assertEqual(ing_res.status_code, status.HTTP_200_OK)
        self.assertEqual(ing_res.data["results"][0]["inci_name"], "Niacinamide")

    def test_save_product_alternatives_and_issue_report(self):
        user = User.objects.create_user(email="saver@example.com")
        self.client.force_authenticate(user=user)

        cerave = Product.objects.get(brand="CeraVe")
        save_res = self.client.post(
            reverse("save-product"),
            {"product_id": str(cerave.id), "notes": "Great daily moisturizer"},
            format="json",
        )
        self.assertEqual(save_res.status_code, status.HTTP_201_CREATED)

        saved_list = self.client.get(reverse("saved-products"))
        self.assertEqual(saved_list.status_code, status.HTTP_200_OK)
        self.assertEqual(saved_list.data["count"], 1)

        alt_res = self.client.get(reverse("product-alternatives", kwargs={"pk": cerave.id}))
        self.assertEqual(alt_res.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(alt_res.data["alternatives"]), 1)

        report_res = self.client.post(
            reverse("product-report-issue", kwargs={"pk": cerave.id}),
            {
                "issue_type": "outdated_formula",
                "description": "Packaging now lists Ceramide EOP too.",
            },
            format="json",
        )
        self.assertEqual(report_res.status_code, status.HTTP_201_CREATED)

        del_res = self.client.delete(
            reverse("remove-saved-product", kwargs={"product_id": cerave.id})
        )
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)
