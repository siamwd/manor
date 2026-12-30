import shutil
import tempfile
from decimal import Decimal

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.models import Profile, Role
from accounts.roles import ALL_PERMISSIONS

from .models import Announcement, Category, Coupon, HomeSection, Order, PaymentMethod, Product, StoreSettings, SubCategory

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
        self.admin = User.objects.create_user("boss", "boss@example.com", "admin-pass!", is_staff=True, is_superuser=True)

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

    def test_store_settings_accept_youtube_video_url(self):
        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            "/api/store-config/",
            {"youtube_video_url": "https://youtu.be/abcdefghijk"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["youtube_video_url"], "https://youtu.be/abcdefghijk")

        response = self.client.patch(
            "/api/store-config/",
            {"youtube_video_url": "https://example.com/watch?v=abcdefghijk"},
        )
        self.assertEqual(response.status_code, 400)

    # ---- roles ----

    def make_staff(self, *permissions, name="helper"):
        role = Role.objects.create(name=f"Role {name}", permissions=list(permissions))
        user = User.objects.create_user(name, f"{name}@example.com", "staff-pass!", is_staff=True)
        Profile.objects.create(user=user, role=role)
        return user

    def test_role_limits_product_actions(self):
        url = f"/api/products/{self.product.id}/"
        new = {"name": "New", "price": 100, "category": self.sub.id}

        def post():
            image = SimpleUploadedFile("n.gif", GIF, content_type="image/gif")
            return self.client.post("/api/products/", {**new, "image": image}).status_code

        self.client.force_authenticate(self.make_staff("products.view", "products.add"))
        self.assertEqual(post(), 201)
        self.assertEqual(self.client.patch(url, {"price": 1}).status_code, 403)
        self.assertEqual(self.client.delete(url).status_code, 403)

        self.client.force_authenticate(self.make_staff("products.view", "products.delete", name="deleter"))
        self.assertEqual(post(), 403)
        self.assertEqual(self.client.delete(url).status_code, 204)

    def test_staff_without_role_or_area_is_locked_out(self):
        order_id = self.checkout().data["id"]
        no_role = User.objects.create_user("norole", "n@example.com", "staff-pass!", is_staff=True)
        for user in (no_role, self.make_staff("products.view")):
            self.client.force_authenticate(user)
            for url in ("dashboard/stats", "dashboard/customers", "coupons", "contact", "subscribers", "reviews", "roles", "order-payments"):
                self.assertEqual(self.client.get(f"/api/{url}/").status_code, 403, url)
            self.assertEqual(self.client.get("/api/orders/").data, [])
            self.assertEqual(self.client.get("/api/order-items/").data, [])
            self.assertEqual(self.client.patch(f"/api/orders/{order_id}/", {"status": "delivered"}).status_code, 403)
            self.assertEqual(self.client.post(f"/api/orders/{order_id}/cancel/").status_code, 404)
            self.assertEqual(self.client.patch("/api/store-config/", {"delivery_charge_inside": 1}).status_code, 403)
            for url in ("categories", "carousels", "promos", "announcements", "home-sections", "payment-methods", "home-sections/reorder"):
                self.assertEqual(self.client.post(f"/api/{url}/", {}).status_code, 403, url)

    def test_order_viewer_cannot_change_orders(self):
        order_id = self.checkout().data["id"]
        self.client.force_authenticate(self.make_staff("orders.view"))
        self.assertEqual(len(self.client.get("/api/orders/").data), 1)
        self.assertEqual(self.client.patch(f"/api/orders/{order_id}/", {"status": "delivered"}).status_code, 403)
        self.assertEqual(self.client.post(f"/api/orders/{order_id}/cancel/").status_code, 403)

    def test_deleting_category_needs_product_delete_too(self):
        self.client.force_authenticate(self.make_staff("categories.view", "categories.delete"))
        self.assertEqual(self.client.delete(f"/api/categories/{self.sub.category_id}/").status_code, 403)
        self.assertEqual(self.client.delete(f"/api/subcategory/{self.sub.id}/").status_code, 403)
        empty = Category.objects.create(name="Empty")
        self.assertEqual(self.client.delete(f"/api/categories/{empty.id}/").status_code, 204)

    def test_owner_grants_changes_and_revokes_access(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post("/api/roles/", {"name": "X", "permissions": ["nope.view"]}, format="json").status_code, 400)
        res = self.client.post("/api/roles/", {"name": "Adder", "permissions": ["coupons.add"]}, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["permissions"], ["coupons.view", "coupons.add"])
        role = res.data["id"]
        url = f"/api/dashboard/customers/{self.user.id}/"
        self.assertEqual(self.client.patch(url, {"role": 9999}, format="json").status_code, 400)
        self.assertTrue(self.client.patch(url, {"role": role}, format="json").data["is_staff"])
        self.assertEqual([r["name"] for r in self.client.get("/api/roles/").data], ["Adder", "Manager"])
        self.assertEqual(self.client.delete(f"/api/roles/{role}/").status_code, 400)

        # Use a real token to prove revoking takes effect without a new login.
        token = self.client.post("/api/auth/login/", {"identifier": "buyer", "password": "s3cret-pass!"}).data
        self.assertEqual(token["user"]["permissions"], ["coupons.view", "coupons.add"])
        auth = {"HTTP_AUTHORIZATION": f"Bearer {token['access']}"}
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/coupons/", **auth).status_code, 200)
        self.client.force_authenticate(self.admin)
        self.assertFalse(self.client.patch(url, {"role": None}, format="json").data["is_staff"])
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/coupons/", **auth).status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.delete(f"/api/roles/{role}/").status_code, 204)

    def test_staff_cannot_escalate_or_block_other_staff(self):
        staff = self.make_staff(*ALL_PERMISSIONS)
        other = self.make_staff("products.view", name="other")
        self.client.force_authenticate(staff)
        self.assertEqual(self.client.post("/api/roles/", {"name": "X", "permissions": ["orders.view"]}, format="json").status_code, 403)
        for target, body in ((self.user, {"role": staff.profile.role_id}), (other, {"is_active": False}), (self.admin, {"is_active": False})):
            self.assertEqual(self.client.patch(f"/api/dashboard/customers/{target.id}/", body, format="json").status_code, 403)
        res = self.client.patch(f"/api/dashboard/customers/{self.user.id}/", {"is_active": False, "is_staff": True}, format="json")
        self.assertEqual((res.data["is_active"], res.data["is_staff"]), (False, False))

    # ---- home page sections ----

    def make_product(self, name, **extra):
        return Product.objects.create(name=name, category=self.sub, image="products/a.gif", price=100, stock=1, **extra)

    def section_names(self, section_id):
        return [p["name"] for p in self.client.get(f"/api/home-sections/{section_id}/products/").data]

    def test_home_sections_are_seeded_in_original_order(self):
        kinds = [s["kind"] for s in self.client.get("/api/home-sections/").data]
        self.assertEqual(
            kinds,
            ["marquee", "categories", "new_arrivals", "promos", "flash_sale", "best_sellers", "video", "features", "newsletter"],
        )

    def test_home_section_limit_and_hand_picked_products(self):
        a, b = self.make_product("A"), self.make_product("B")
        hidden = self.make_product("Hidden", is_available=False)
        best = HomeSection.objects.get(kind="best_sellers")
        url = f"/api/home-sections/{best.id}/"
        self.assertEqual(len(self.section_names(best.id)), 3)

        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.patch(url, {"limit": 2}, format="json").status_code, 200)
        self.assertEqual(len(self.section_names(best.id)), 2)
        self.assertEqual(self.client.patch(url, {"limit": 0}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(url, {"source": "manual"}, format="json").status_code, 400)
        res = self.client.patch(url, {"source": "manual", "product_ids": [b.id, hidden.id, a.id, b.id, 99999]}, format="json")
        self.assertEqual(res.data["product_ids"], [b.id, hidden.id, a.id])
        self.client.force_authenticate(None)
        self.assertEqual(self.section_names(best.id), ["B", "A"])

    def test_new_arrivals_falls_back_to_newest(self):
        section = HomeSection.objects.get(kind="new_arrivals")
        self.assertEqual(self.section_names(section.id), ["Oxford Shirt"])
        self.make_product("Fresh", is_new_arrival=True)
        self.assertEqual(self.section_names(section.id), ["Fresh"])

    def test_custom_home_section_create_reorder_delete(self):
        payload = {"title": "Winter", "source": "category", "category": self.sub.category_id}
        self.assertEqual(self.client.post("/api/home-sections/", payload, format="json").status_code, 401)
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.post("/api/home-sections/", payload, format="json").status_code, 403)
        self.assertEqual(self.client.post("/api/home-sections/reorder/", {"ids": []}, format="json").status_code, 403)

        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post("/api/home-sections/", {"title": "Winter"}, format="json").status_code, 400)
        res = self.client.post("/api/home-sections/", payload, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        winter = res.data["id"]
        self.assertEqual(res.data["kind"], "custom")
        self.assertEqual(self.section_names(winter), ["Oxford Shirt"])

        ids = [s["id"] for s in self.client.get("/api/home-sections/").data]
        self.assertEqual(ids[-1], winter)
        ids = [winter] + ids[:-1]
        self.assertEqual(self.client.post("/api/home-sections/reorder/", {"ids": ids[1:]}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/home-sections/reorder/", {"ids": ids}, format="json").status_code, 200)
        self.assertEqual([s["id"] for s in self.client.get("/api/home-sections/").data], ids)

        self.client.patch(f"/api/home-sections/{winter}/", {"is_active": False}, format="json")
        public = [s["id"] for s in self.client.get("/api/home-sections/", {"public": 1}).data]
        self.assertNotIn(winter, public)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(f"/api/home-sections/{winter}/products/").status_code, 404)

        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.delete(f"/api/home-sections/{ids[1]}/").status_code, 400)
        self.assertEqual(self.client.delete(f"/api/home-sections/{winter}/").status_code, 204)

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
