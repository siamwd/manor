import shutil
import tempfile
from decimal import Decimal

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.models import Profile

from .models import Announcement, Category, Coupon, Order, PaymentMethod, Product, StoreSettings, SubCategory

MEDIA = tempfile.mkdtemp()
GIF = (
    b"GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff!\xf9\x04\x01\x00\x00\x00"
    b"\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;"
)


@override_settings(MEDIA_ROOT=MEDIA)
class StoreTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def setUp(self):
        cat = Category.objects.create(name="Men")
        self.sub = SubCategory.objects.create(name="Shirts", category=cat)
        self.product = Product.objects.create(
            name="Oxford Shirt",
            category=self.sub,
            image=SimpleUploadedFile("a.gif", GIF, content_type="image/gif"),
            price=Decimal("1500"),
            discount_price=Decimal("1200"),
            stock=5,
            sizes="S,M,L",
        )
        PaymentMethod.objects.all().delete()  # drop rows seeded by migrations
        self.cod = PaymentMethod.objects.create(name="Cash on delivery", code="cod", kind="cod")
        self.bkash = PaymentMethod.objects.create(name="bKash", code="bkash", kind="mobile", account_number="01800000000")
        self.card = PaymentMethod.objects.create(name="Card", code="card", kind="card")
        StoreSettings.objects.update_or_create(
            pk=1, defaults={"delivery_charge_inside": 60, "delivery_charge_outside": 120, "free_shipping_threshold": 3000}
        )
        self.user = User.objects.create_user("buyer", "buyer@example.com", "s3cret-pass!")
        Profile.objects.create(user=self.user, phone="01711111111")
        self.admin = User.objects.create_user("boss", "boss@example.com", "admin-pass!", is_staff=True)

    def checkout(self, **overrides):
        payload = {
            "name": "Rahim",
            "phone": "01722222222",
            "address": "Road 1",
            "city": "Dhaka",
            "delivery_zone": "inside",
            "paymentmethod": self.cod.id,
            "items": [{"product": self.product.id, "quantity": 2, "size": "M", "price": 1}],
        }
        payload.update(overrides)
        return self.client.post("/api/orders/", payload, format="json")

    # ---- catalogue ----

    def test_slug_and_sku_generated(self):
        self.assertEqual(self.product.slug, "oxford-shirt")
        self.assertTrue(self.product.sku.startswith("MNR-"))
        res = self.client.get("/api/products/oxford-shirt/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["discount_percent"], 20)
        self.assertEqual(res.data["size_list"], ["S", "M", "L"])

    def test_anonymous_cannot_create_product(self):
        res = self.client.post("/api/products/", {"name": "x", "price": 1})
        self.assertIn(res.status_code, (401, 403))

    def test_hidden_products_not_public(self):
        self.product.is_available = False
        self.product.save()
        self.assertEqual(len(self.client.get("/api/products/").data), 0)
        self.client.force_authenticate(self.admin)
        self.assertEqual(len(self.client.get("/api/products/").data), 1)

    def test_filters(self):
        self.assertEqual(len(self.client.get("/api/products/", {"search": "oxford"}).data), 1)
        self.assertEqual(len(self.client.get("/api/products/", {"size": "XL"}).data), 0)
        self.assertEqual(len(self.client.get("/api/products/", {"on_sale": 1}).data), 1)
        self.assertEqual(len(self.client.get("/api/products/", {"max_price": 1000}).data), 0)

    # ---- checkout ----

    def test_checkout_uses_database_prices_and_reduces_stock(self):
        res = self.checkout()
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(Decimal(res.data["subtotal"]), Decimal("2400"))
        self.assertEqual(Decimal(res.data["delivery_charge"]), Decimal("60"))
        self.assertEqual(Decimal(res.data["total"]), Decimal("2460"))
        self.assertEqual(res.data["items"][0]["size"], "M")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)

    def test_free_shipping_over_threshold(self):
        res = self.checkout(items=[{"product": self.product.id, "quantity": 3}], delivery_zone="outside")
        self.assertEqual(Decimal(res.data["delivery_charge"]), Decimal("0"))

    def test_checkout_rejects_insufficient_stock(self):
        res = self.checkout(items=[{"product": self.product.id, "quantity": 9}])
        self.assertEqual(res.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_coupon(self):
        Coupon.objects.create(code="save10", value=10)
        res = self.client.post("/api/coupons/apply/", {"code": "SAVE10", "subtotal": 2400}, format="json")
        self.assertEqual(Decimal(res.data["discount"]), Decimal("240"))
        res = self.checkout(coupon_code="save10")
        self.assertEqual(Decimal(res.data["discount"]), Decimal("240"))
        self.assertEqual(Coupon.objects.get().used_count, 1)

    def test_invalid_coupon_rejected(self):
        Coupon.objects.create(code="BIG", value=100, discount_type="fixed", min_order=5000)
        self.assertEqual(self.checkout(coupon_code="BIG").status_code, 400)

    def test_cancel_restocks(self):
        self.client.force_authenticate(self.user)
        order_id = self.checkout().data["id"]
        res = self.client.post(f"/api/orders/{order_id}/cancel/")
        self.assertEqual(res.data["status"], "cancelled")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

    def test_track_order(self):
        data = self.checkout().data
        res = self.client.get("/api/orders/track/", {"order_number": data["order_number"], "phone": "01722222222"})
        self.assertEqual(res.status_code, 200)
        res = self.client.get("/api/orders/track/", {"order_number": data["order_number"], "phone": "000"})
        self.assertEqual(res.status_code, 404)

    def test_customers_only_see_own_orders(self):
        self.checkout()  # guest order
        self.client.force_authenticate(self.user)
        self.assertEqual(len(self.client.get("/api/orders/").data), 0)
        self.client.force_authenticate(self.admin)
        self.assertEqual(len(self.client.get("/api/orders/").data), 1)

    def test_only_staff_update_order_status(self):
        self.client.force_authenticate(self.user)
        order_id = self.checkout().data["id"]
        self.assertEqual(self.client.patch(f"/api/orders/{order_id}/", {"status": "delivered"}).status_code, 403)

    # ---- dashboard & auth ----

    def test_dashboard_requires_staff(self):
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get("/api/dashboard/stats/").status_code, 403)
        self.checkout()
        self.client.force_authenticate(self.admin)
        res = self.client.get("/api/dashboard/stats/", {"days": 7})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["kpis"]["orders"], 1)
        self.assertEqual(len(res.data["series"]), 7)
        self.assertEqual(res.data["top_products"][0]["quantity"], 2)

    def test_login_with_phone_email_or_username(self):
        for ident in ("01711111111", "buyer@example.com", "buyer"):
            res = self.client.post("/api/auth/login/", {"identifier": ident, "password": "s3cret-pass!"})
            self.assertEqual(res.status_code, 200, ident)
            self.assertIn("access", res.data)
        res = self.client.post("/api/auth/login/", {"identifier": "buyer", "password": "wrong"})
        self.assertEqual(res.status_code, 400)

    def test_register_returns_tokens(self):
        res = self.client.post(
            "/api/auth/register/",
            {"first_name": "Nadia", "email": "nadia@example.com", "phone": "01733333333", "password": "Very-strong-1"},
        )
        self.assertEqual(res.status_code, 201, res.data)
        self.assertIn("access", res.data)
        self.assertEqual(res.data["user"]["phone"], "01733333333")

    def test_review(self):
        self.client.force_authenticate(self.user)
        res = self.client.post(f"/api/products/{self.product.id}/reviews/", {"rating": 4, "comment": "Nice"})
        self.assertEqual(res.status_code, 201)
        self.assertEqual(self.client.get(f"/api/products/{self.product.id}/").data["rating"], 4.0)

    # ---- store settings, announcements, payments ----

    def test_store_settings_drive_delivery_charge(self):
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.patch("/api/store-config/", {"free_shipping_threshold": 1000}).status_code, 403)
        self.client.force_authenticate(self.admin)
        res = self.client.patch("/api/store-config/", {"free_shipping_threshold": 2000, "delivery_charge_inside": 80})
        self.assertEqual(res.data["free_shipping_threshold"], 2000)
        self.client.force_authenticate(None)
        # 2 x 1200 = 2400 >= 2000 -> free
        self.assertEqual(Decimal(self.checkout().data["delivery_charge"]), Decimal("0"))
        StoreSettings.objects.filter(pk=1).update(free_shipping_threshold=0)
        self.product.stock = 5
        self.product.save()
        self.assertEqual(Decimal(self.checkout().data["delivery_charge"]), Decimal("80"))

    def test_only_active_announcements_are_public(self):
        Announcement.objects.all().delete()
        Announcement.objects.create(text="Live", placement="topbar")
        Announcement.objects.create(text="Hidden", placement="topbar", is_active=False)
        texts = [a["text"] for a in self.client.get("/api/store-config/").data["announcements"]]
        self.assertEqual(texts, ["Live"])
        self.assertEqual(self.client.post("/api/announcements/", {"text": "x"}).status_code, 401)

    def test_mobile_banking_requires_transaction_id(self):
        self.assertEqual(self.checkout(paymentmethod=self.bkash.id).status_code, 400)
        res = self.checkout(paymentmethod=self.bkash.id, payment_phone="01733333333", transaction_id="9BC4XY12ZQ")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["transaction_id"], "9BC4XY12ZQ")
        self.assertEqual(res.data["payment_status"], "unpaid")

    def test_card_rejected_until_gateway_connected(self):
        self.assertEqual(self.checkout(paymentmethod=self.card.id).status_code, 400)

    def test_mobile_without_account_number_rejected(self):
        PaymentMethod.objects.filter(pk=self.bkash.pk).update(account_number="")
        res = self.checkout(paymentmethod=self.bkash.id, payment_phone="01733333333", transaction_id="9BC4XY12ZQ")
        self.assertEqual(res.status_code, 400)
