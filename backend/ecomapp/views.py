from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models.deletion import ProtectedError
from django.db.models import Count, F, Max, Prefetch, Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from accounts.models import Profile, Role
from accounts.roles import AREAS, has_access

from .models import (
    Carousle,
    Cart,
    CartItem,
    Category,
    ContactMessage,
    Coupon,
    Order,
    Orderitem,
    Orderpayment,
    PaymentMethod,
    Product,
    ProductImage,
    Review,
    SubCategory,
    Subscriber,
    Announcement,
    PromoBanner,
    HomeSection,
    StoreSettings,
)
from .payments import get_gateway
from .permissions import IsOwner, area, requires
from .serializers import (
    CarousleSerializer,
    CartItemSerializer,
    CartSerializer,
    CategorySerializer,
    CheckoutSerializer,
    ContactMessageSerializer,
    CouponSerializer,
    OrderItemSerializer,
    OrderPaymentSerializer,
    OrderSerializer,
    PaymentMethodSerializer,
    ProductSerializer,
    ReviewSerializer,
    SubCategorySerializer,
    SubscriberSerializer,
    AnnouncementSerializer,
    PromoBannerSerializer,
    HomeSectionSerializer,
    RoleSerializer,
    StoreSettingsSerializer,
)


def can(request, permission):
    return has_access(request.user, permission)


def delete_would_remove_products(request, products):
    """Deleting a category also deletes its products, so that needs its own permission."""
    if can(request, "products.delete") or not products.exists():
        return None
    return Response(
        {"detail": "This contains products, and your role cannot delete products."},
        status=status.HTTP_403_FORBIDDEN,
    )


def product_queryset():
    return (
        Product.objects.select_related("category", "category__category")
        .prefetch_related("images", "reviews")
    )


def delivery_charge_for(zone, subtotal):
    store = StoreSettings.load()
    threshold = Decimal(store.free_shipping_threshold)
    if threshold and subtotal >= threshold:
        return Decimal("0")
    if zone == "outside":
        return Decimal(store.delivery_charge_outside)
    return Decimal(store.delivery_charge_inside)


# =========================================================
# CATALOG
# =========================================================


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [area("categories", public_read=True)]

    def get_queryset(self):
        qs = Category.objects.prefetch_related("subcategories")
        if not can(self.request, "categories.view"):
            qs = qs.filter(is_active=True)
        return qs

    def get_object(self):
        lookup = self.kwargs.get("pk")
        qs = self.get_queryset()
        if lookup and not str(lookup).isdigit():
            return get_object_or_404(qs, slug=lookup)
        return super().get_object()

    def destroy(self, request, *args, **kwargs):
        products = Product.objects.filter(category__category=self.get_object())
        return delete_would_remove_products(request, products) or super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["get"], url_path="products")
    def products(self, request, pk=None):
        category = self.get_object()
        products = product_queryset().filter(category__category=category, is_available=True)
        subcategories = SubCategory.objects.filter(category=category)
        return Response(
            {
                "category": category.name,
                "subcategories": SubCategorySerializer(
                    subcategories, many=True, context={"request": request}
                ).data,
                "products": ProductSerializer(
                    products, many=True, context={"request": request}
                ).data,
            }
        )


class SubCategoryViewswt(viewsets.ModelViewSet):
    queryset = SubCategory.objects.select_related("category")
    serializer_class = SubCategorySerializer
    permission_classes = [area("categories", public_read=True)]

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(category_id=category)
        return qs

    def destroy(self, request, *args, **kwargs):
        products = Product.objects.filter(category=self.get_object())
        return delete_would_remove_products(request, products) or super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["get"], url_path="products")
    def products(self, request, pk=None):
        subcategory = self.get_object()
        products = product_queryset().filter(category=subcategory, is_available=True)
        return Response(
            {
                "subcategory": subcategory.name,
                "category": subcategory.category_id,
                "products": ProductSerializer(
                    products, many=True, context={"request": request}
                ).data,
            }
        )


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [area("products", public_read=True)]

    def get_queryset(self):
        qs = product_queryset()
        p = self.request.query_params

        # Hidden products are visible to staff only (unless they ask otherwise).
        if not can(self.request, "products.view") or p.get("public") == "1":
            qs = qs.filter(is_available=True)

        if p.get("search"):
            term = p["search"].strip()
            qs = qs.filter(
                Q(name__icontains=term)
                | Q(description__icontains=term)
                | Q(sku__icontains=term)
                | Q(category__name__icontains=term)
                | Q(category__category__name__icontains=term)
            )
        if p.get("category"):
            qs = qs.filter(
                Q(category__category_id=p["category"]) | Q(category__category__slug=p["category"])
                if p["category"].isdigit()
                else Q(category__category__slug=p["category"])
            )
        if p.get("subcategory"):
            qs = qs.filter(category_id__in=p["subcategory"].split(","))
        if p.get("min_price"):
            qs = qs.filter(price__gte=p["min_price"])
        if p.get("max_price"):
            qs = qs.filter(price__lte=p["max_price"])
        if p.get("size"):
            size_q = Q()
            for s in p["size"].split(","):
                size_q |= Q(sizes__icontains=s.strip())
            qs = qs.filter(size_q)
        for flag in ("is_new_arrival", "is_featured", "is_flash_sale"):
            if p.get(flag) in ("1", "true"):
                qs = qs.filter(**{flag: True})
        if p.get("on_sale") in ("1", "true"):
            qs = qs.filter(discount_price__isnull=False, discount_price__lt=F("price"))
        if p.get("in_stock") in ("1", "true"):
            qs = qs.filter(stock__gt=0)
        if p.get("exclude"):
            qs = qs.exclude(id=p["exclude"])

        sort = p.get("sort")
        if sort == "price_asc":
            qs = qs.order_by("price")
        elif sort == "price_desc":
            qs = qs.order_by("-price")
        elif sort == "newest":
            qs = qs.order_by("-created_at")
        elif sort == "popular":
            qs = qs.annotate(sold=Sum("orderitem__quantity")).order_by(
                F("sold").desc(nulls_last=True), "-is_featured", "order", "-created_at"
            )
        elif sort == "name":
            qs = qs.order_by("name")

        if p.get("limit", "").isdigit():
            qs = qs[: int(p["limit"])]
        return qs

    def get_object(self):
        lookup = self.kwargs.get("pk")
        qs = product_queryset()
        if not can(self.request, "products.view"):
            qs = qs.filter(is_available=True)
        if lookup and not str(lookup).isdigit():
            return get_object_or_404(qs, slug=lookup)
        obj = get_object_or_404(qs, pk=lookup)
        self.check_object_permissions(self.request, obj)
        return obj

    @action(detail=False, methods=["get"], url_path="new-arrivals")
    def new_arrivals(self, request):
        products = product_queryset().filter(is_new_arrival=True, is_available=True)
        return Response(self.get_serializer(products, many=True).data)

    @action(detail=True, methods=["get"])
    def related(self, request, pk=None):
        product = self.get_object()
        qs = product_queryset().filter(is_available=True).exclude(pk=product.pk)
        if product.category_id:
            same = qs.filter(category__category_id=product.category.category_id)
            qs = same if same.exists() else qs
        return Response(self.get_serializer(qs[:8], many=True).data)

    @action(detail=True, methods=["get", "post"], permission_classes=[AllowAny])
    def reviews(self, request, pk=None):
        product = self.get_object()
        if request.method == "GET":
            reviews = product.reviews.filter(is_approved=True).select_related("user")
            return Response(ReviewSerializer(reviews, many=True).data)

        if not request.user.is_authenticated:
            return Response(
                {"detail": "Please sign in to write a review."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        try:
            rating = int(request.data.get("rating", 0))
        except (TypeError, ValueError):
            rating = 0
        if not 1 <= rating <= 5:
            return Response(
                {"rating": "Please choose a rating from 1 to 5."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        review, _ = Review.objects.update_or_create(
            product=product,
            user=request.user,
            defaults={"rating": rating, "comment": str(request.data.get("comment", ""))[:2000]},
        )
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)

    @action(
        detail=True,
        methods=["delete"],
        url_path=r"images/(?P<image_id>\d+)",
        permission_classes=[requires("products.change")],
    )
    def delete_image(self, request, pk=None, image_id=None):
        image = get_object_or_404(ProductImage, pk=image_id, product_id=pk)
        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReviewViewSet(
    mixins.ListModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Admin moderation of reviews."""

    queryset = Review.objects.select_related("user", "product")
    serializer_class = ReviewSerializer
    permission_classes = [area("reviews")]

    def perform_update(self, serializer):
        approved = self.request.data.get("is_approved")
        if approved is not None:
            serializer.save(is_approved=str(approved).lower() in ("1", "true"))
        else:
            serializer.save()


class CarousleViewSet(viewsets.ModelViewSet):
    serializer_class = CarousleSerializer
    permission_classes = [area("banners", public_read=True)]

    def get_queryset(self):
        qs = Carousle.objects.all()
        if not can(self.request, "banners.view"):
            qs = qs.filter(is_active=True)
        return qs


# =========================================================
# ORDERS
# =========================================================


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_permissions(self):
        if self.action in ("create", "track"):
            return [AllowAny()]
        if self.action in ("partial_update", "update", "destroy"):
            return [area("orders")()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = Order.objects.select_related("user", "paymentmethod").prefetch_related(
            Prefetch("items", queryset=Orderitem.objects.select_related("product"))
        )
        user = self.request.user
        if not has_access(user, "orders.view") or self.request.query_params.get("mine"):
            qs = qs.filter(user=user) if user.is_authenticated else qs.none()
        p = self.request.query_params
        if p.get("status"):
            qs = qs.filter(status=p["status"])
        if p.get("search"):
            t = p["search"].strip()
            qs = qs.filter(
                Q(order_number__icontains=t)
                | Q(name__icontains=t)
                | Q(phone__icontains=t)
                | Q(transaction_id__icontains=t)
            )
        return qs

    def create(self, request, *args, **kwargs):
        """Checkout. Prices are always taken from the database, never from the client."""
        checkout = CheckoutSerializer(data=request.data)
        checkout.is_valid(raise_exception=True)
        data = checkout.validated_data

        payment_method = PaymentMethod.objects.filter(
            pk=data["paymentmethod"], is_active=True
        ).first()
        if not payment_method:
            return Response(
                {"paymentmethod": "Please choose a valid payment method."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        gateway = get_gateway(payment_method)
        payment_phone = data.get("payment_phone", "").strip()
        transaction_id = data.get("transaction_id", "").strip()
        if payment_method.kind == "card" and not gateway:
            return Response(
                {"paymentmethod": "Card payment is not available yet. Please choose another method."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if payment_method.kind == "mobile" and not gateway:
            if not payment_method.account_number:
                return Response(
                    {"paymentmethod": f"{payment_method.name} is not available yet. Please choose another method."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not payment_phone or not transaction_id:
                return Response(
                    {
                        "transaction_id": f"Please enter the {payment_method.name} number you paid from "
                        "and the transaction ID."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        with transaction.atomic():
            ids = [i["product"] for i in data["items"]]
            products = {
                p.pk: p for p in Product.objects.select_for_update().filter(pk__in=ids)
            }
            lines = []
            subtotal = Decimal("0")
            for item in data["items"]:
                product = products.get(item["product"])
                if not product or not product.is_available:
                    return Response(
                        {"items": "A product in your bag is no longer available."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                needed = item["quantity"] + sum(
                    l["quantity"] for l in lines if l["product"].pk == product.pk
                )
                if needed > product.stock:
                    return Response(
                        {"items": f"Only {product.stock} left of “{product.name}”."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                price = product.final_price
                subtotal += price * item["quantity"]
                lines.append({**item, "product": product, "price": price})

            discount = Decimal("0")
            coupon = None
            code = data.get("coupon_code", "").strip().upper()
            if code:
                coupon = Coupon.objects.select_for_update().filter(code=code).first()
                if not coupon:
                    return Response(
                        {"coupon_code": "Invalid coupon code."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                discount, error = coupon.evaluate(subtotal)
                if error:
                    return Response({"coupon_code": error}, status=status.HTTP_400_BAD_REQUEST)

            delivery = delivery_charge_for(data["delivery_zone"], subtotal - discount)
            order = Order.objects.create(
                user=request.user if request.user.is_authenticated else None,
                name=data["name"],
                phone=data["phone"],
                email=data.get("email", ""),
                address=data["address"],
                city=data["city"],
                note=data.get("note", ""),
                subtotal=subtotal,
                delivery_charge=delivery,
                discount=discount,
                coupon_code=code if coupon else "",
                total=subtotal - discount + delivery,
                paymentmethod=payment_method,
                payment_phone=payment_phone if payment_method.is_online else "",
                transaction_id=transaction_id if payment_method.is_online else "",
            )
            for line in lines:
                product = line["product"]
                Orderitem.objects.create(
                    order=order,
                    product=product,
                    product_name=product.name,
                    size=line.get("size", ""),
                    color=line.get("color", ""),
                    quantity=line["quantity"],
                    price=line["price"],
                )
                Product.objects.filter(pk=product.pk).update(stock=F("stock") - line["quantity"])
            if coupon:
                Coupon.objects.filter(pk=coupon.pk).update(used_count=F("used_count") + 1)

        order = Order.objects.get(pk=order.pk)
        data = OrderSerializer(order, context={"request": request}).data
        if gateway:
            # Hand over to the payment gateway; the storefront redirects there.
            data["payment_url"] = gateway.start(order, request)
        return Response(data, status=status.HTTP_201_CREATED)

    def perform_update(self, serializer):
        old_status = serializer.instance.status
        order = serializer.save()
        # Put stock back when an order is cancelled.
        if order.status == "cancelled" and old_status != "cancelled":
            for item in order.items.all():
                if item.product_id:
                    Product.objects.filter(pk=item.product_id).update(
                        stock=F("stock") + item.quantity
                    )
        elif old_status == "cancelled" and order.status != "cancelled":
            for item in order.items.all():
                if item.product_id:
                    Product.objects.filter(pk=item.product_id).update(
                        stock=F("stock") - item.quantity
                    )
        if order.status == "delivered" and order.paymentmethod.name.lower().startswith("cash"):
            if order.payment_status == "unpaid":
                order.payment_status = "paid"
                order.save(update_fields=["payment_status"])

    @action(detail=False, methods=["get"])
    def track(self, request):
        number = request.query_params.get("order_number", "").strip()
        phone = request.query_params.get("phone", "").strip()
        order = (
            Order.objects.filter(order_number__iexact=number, phone=phone)
            .prefetch_related("items__product")
            .first()
        )
        if not order:
            return Response(
                {"detail": "No order found with that order number and phone."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(OrderSerializer(order, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.user_id != request.user.id and not can(request, "orders.change"):
            return Response(status=status.HTTP_403_FORBIDDEN)
        if order.status not in ("pending", "confirmed"):
            return Response(
                {"detail": "This order can no longer be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = self.get_serializer(order, data={"status": "cancelled"}, partial=True)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(self.get_serializer(order).data)


class OrderItemViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Orderitem.objects.select_related("order", "product")
        if can(self.request, "orders.view"):
            return qs
        return qs.filter(order__user=self.request.user)


class PaymentMethodViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentMethodSerializer
    permission_classes = [area("settings", public_read=True)]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This method is used by existing orders — disable it instead."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    def get_queryset(self):
        qs = PaymentMethod.objects.all()
        if not can(self.request, "settings.view"):
            qs = qs.filter(is_active=True)
        return qs


class OrderPaymentViewSet(viewsets.ModelViewSet):
    queryset = Orderpayment.objects.all()
    serializer_class = OrderPaymentSerializer
    permission_classes = [area("orders")]


class CouponViewSet(viewsets.ModelViewSet):
    queryset = Coupon.objects.all()
    serializer_class = CouponSerializer
    permission_classes = [area("coupons")]

    @action(detail=False, methods=["post"], permission_classes=[AllowAny])
    def apply(self, request):
        code = str(request.data.get("code", "")).strip().upper()
        try:
            subtotal = Decimal(str(request.data.get("subtotal", 0)))
        except Exception:
            subtotal = Decimal("0")
        coupon = Coupon.objects.filter(code=code).first()
        if not coupon:
            return Response({"detail": "Invalid coupon code."}, status=status.HTTP_400_BAD_REQUEST)
        discount, error = coupon.evaluate(subtotal)
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"code": coupon.code, "discount": discount})


# =========================================================
# MISC
# =========================================================


class SubscriberViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Subscriber.objects.all()
    serializer_class = SubscriberSerializer

    def get_permissions(self):
        return [AllowAny()] if self.action == "create" else [area("settings")()]

    def create(self, request, *args, **kwargs):
        email = str(request.data.get("email", "")).strip().lower()
        serializer = self.get_serializer(data={"email": email})
        if Subscriber.objects.filter(email=email).exists():
            return Response({"detail": "You're already subscribed."})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_permissions(self):
        return [AllowAny()] if self.action == "create" else [area("messages")()]

    def perform_update(self, serializer):
        serializer.save(is_read=str(self.request.data.get("is_read", True)).lower() in ("1", "true"))


def store_config_payload():
    store = StoreSettings.load()
    return {
        "currency": "৳",
        "delivery_inside": store.delivery_charge_inside,
        "delivery_outside": store.delivery_charge_outside,
        "free_shipping_threshold": store.free_shipping_threshold,
        "support_phone": store.support_phone,
        "support_email": store.support_email,
        "youtube_video_url": store.youtube_video_url,
        "announcements": AnnouncementSerializer(
            Announcement.objects.filter(is_active=True), many=True
        ).data,
    }


@api_view(["GET", "PATCH"])
@permission_classes([AllowAny])
def store_config(request):
    if request.method == "PATCH":
        if not can(request, "homepage.change"):
            return Response(status=status.HTTP_403_FORBIDDEN)
        serializer = StoreSettingsSerializer(StoreSettings.load(), data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
    return Response(store_config_payload())


class AnnouncementViewSet(viewsets.ModelViewSet):
    serializer_class = AnnouncementSerializer
    permission_classes = [area("homepage", public_read=True)]

    def get_queryset(self):
        qs = Announcement.objects.all()
        if not can(self.request, "homepage.view"):
            qs = qs.filter(is_active=True)
        return qs


class PromoBannerViewSet(viewsets.ModelViewSet):
    serializer_class = PromoBannerSerializer
    permission_classes = [area("homepage", public_read=True)]

    def get_queryset(self):
        qs = PromoBanner.objects.all()
        if not can(self.request, "homepage.view"):
            qs = qs.filter(is_active=True)
        return qs


def home_section_products(section):
    """Visible products of a home section, in display order."""
    qs = product_queryset().filter(is_available=True)
    limit = section.limit
    newest = qs.order_by("-created_at", "-id")
    on_sale = qs.filter(discount_price__isnull=False, discount_price__lt=F("price"))
    popular = qs.annotate(sold=Sum("orderitem__quantity")).order_by(
        F("sold").desc(nulls_last=True), "-created_at", "-id"
    )

    if section.source == "manual":
        found = {p.id: p for p in qs.filter(id__in=section.product_ids)}
        return [found[pk] for pk in section.product_ids if pk in found]
    if section.source == "category":
        return list(qs.filter(category__category_id=section.category_id)[:limit]) if section.category_id else []
    if section.source == "newest":
        return list(newest[:limit])
    if section.source == "popular":
        return list(popular[:limit])
    if section.source == "on_sale":
        return list(on_sale[:limit])
    if section.source == "featured":
        return list(qs.filter(is_featured=True)[:limit])

    # Automatic: flagged products first choice, sensible fallback otherwise.
    if section.kind == "new_arrivals":
        return list(qs.filter(is_new_arrival=True)[:limit]) or list(newest[:limit])
    if section.kind == "flash_sale":
        return list(qs.filter(is_flash_sale=True)[:limit]) or list(on_sale[:limit])
    if section.kind == "best_sellers":
        return list(popular[:limit])
    return []


class HomeSectionViewSet(viewsets.ModelViewSet):
    serializer_class = HomeSectionSerializer
    permission_classes = [area("homepage", public_read=True)]

    def get_queryset(self):
        qs = HomeSection.objects.select_related("category")
        if not can(self.request, "homepage.view") or self.request.query_params.get("public") == "1":
            qs = qs.filter(is_active=True)
        return qs

    def perform_create(self, serializer):
        last = HomeSection.objects.aggregate(last=Max("order"))["last"]
        serializer.save(kind=HomeSection.CUSTOM, order=0 if last is None else last + 1)

    def destroy(self, request, *args, **kwargs):
        section = self.get_object()
        if section.kind != HomeSection.CUSTOM:
            return Response(
                {"detail": "Built-in sections can be hidden but not deleted."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        section.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["get"])
    def products(self, request, pk=None):
        products = home_section_products(self.get_object())
        return Response(ProductSerializer(products, many=True, context={"request": request}).data)

    @action(detail=False, methods=["post"], permission_classes=[requires("homepage.change")])
    def reorder(self, request):
        """Save the display order: {"ids": [3, 1, 2]} must list every section once."""
        ids = request.data.get("ids")
        with transaction.atomic():
            sections = {s.id: s for s in HomeSection.objects.select_for_update()}
            if (
                not isinstance(ids, list)
                or not all(type(pk) is int for pk in ids)
                or sorted(ids) != sorted(sections)
            ):
                return Response(
                    {"detail": "The section list has changed. Please reload and try again."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            for position, pk in enumerate(ids):
                sections[pk].order = position
            HomeSection.objects.bulk_update(sections.values(), ["order"])
        return Response(self.get_serializer(self.get_queryset(), many=True).data)


# =========================================================
# CART (server-side cart for signed-in users; kept for compatibility)
# =========================================================


class CartViewSet(viewsets.ModelViewSet):
    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Cart.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class CartItemViewSet(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return CartItem.objects.filter(cart__user=self.request.user)


# =========================================================
# ADMIN DASHBOARD
# =========================================================


@api_view(["GET"])
@permission_classes([requires("overview.view")])
def dashboard_stats(request):
    try:
        days = max(7, min(int(request.query_params.get("days", 30)), 365))
    except ValueError:
        days = 30
    now = timezone.now()
    start = timezone.localtime(now - timedelta(days=days - 1)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    prev_start = start - timedelta(days=days)

    valid = Order.objects.exclude(status="cancelled")
    period = valid.filter(created_at__gte=start)
    prev = valid.filter(created_at__gte=prev_start, created_at__lt=start)

    def totals(qs):
        agg = qs.aggregate(revenue=Sum("total"), orders=Count("id"))
        return float(agg["revenue"] or 0), agg["orders"]

    revenue, orders = totals(period)
    prev_revenue, prev_orders = totals(prev)
    customers = User.objects.filter(is_staff=False, date_joined__gte=start).count()
    prev_customers = User.objects.filter(
        is_staff=False, date_joined__gte=prev_start, date_joined__lt=start
    ).count()

    def change(cur, old):
        if not old:
            return None
        return round((cur - old) / old * 100, 1)

    by_day = {}
    for created, total in period.values_list("created_at", "total"):
        d = timezone.localtime(created).date()
        row = by_day.setdefault(d, {"revenue": 0, "orders": 0})
        row["revenue"] += float(total)
        row["orders"] += 1
    series = []
    for i in range(days):
        d = (timezone.localtime(start) + timedelta(days=i)).date()
        row = by_day.get(d, {})
        series.append(
            {
                "date": d.isoformat(),
                "revenue": float(row.get("revenue") or 0),
                "orders": row.get("orders") or 0,
            }
        )

    status_counts = dict(
        Order.objects.filter(created_at__gte=start)
        .values_list("status")
        .annotate(c=Count("id"))
    )
    by_status = [
        {"status": key, "label": label, "count": status_counts.get(key, 0)}
        for key, label in Order.STATUS_CHOICES
    ]

    top = (
        Orderitem.objects.filter(order__created_at__gte=start)
        .exclude(order__status="cancelled")
        .values("product_id", "product_name")
        .annotate(qty=Sum("quantity"), revenue=Sum(F("price") * F("quantity")))
        .order_by("-qty")[:5]
    )
    top_products = []
    images = {
        p.pk: p
        for p in Product.objects.filter(pk__in=[t["product_id"] for t in top if t["product_id"]])
    }
    for t in top:
        p = images.get(t["product_id"])
        top_products.append(
            {
                "id": t["product_id"],
                "name": t["product_name"] or (p.name if p else "Deleted product"),
                "quantity": t["qty"],
                "revenue": float(t["revenue"] or 0),
                "image": request.build_absolute_uri(p.image.url) if p and p.image else None,
            }
        )

    low_stock = Product.objects.filter(stock__lte=settings.LOW_STOCK_THRESHOLD).order_by("stock")[:6]
    recent = Order.objects.select_related("paymentmethod", "user").prefetch_related("items")[:6]

    return Response(
        {
            "days": days,
            "kpis": {
                "revenue": revenue,
                "revenue_change": change(revenue, prev_revenue),
                "orders": orders,
                "orders_change": change(orders, prev_orders),
                "avg_order_value": round(revenue / orders, 2) if orders else 0,
                "avg_order_value_change": change(
                    revenue / orders if orders else 0,
                    prev_revenue / prev_orders if prev_orders else 0,
                ),
                "new_customers": customers,
                "customers_change": change(customers, prev_customers),
                "total_products": Product.objects.count(),
                "pending_orders": Order.objects.filter(status="pending").count(),
                "total_customers": User.objects.filter(is_staff=False).count(),
                "unread_messages": ContactMessage.objects.filter(is_read=False).count(),
            },
            "series": series,
            "by_status": by_status,
            "top_products": top_products,
            "low_stock": [
                {
                    "id": p.id,
                    "name": p.name,
                    "stock": p.stock,
                    "sku": p.sku,
                    "image": request.build_absolute_uri(p.image.url) if p.image else None,
                }
                for p in low_stock
            ],
            "recent_orders": OrderSerializer(recent, many=True, context={"request": request}).data,
        }
    )


def access_payload(user):
    role = getattr(getattr(user, "profile", None), "role", None)
    return {
        "is_active": user.is_active,
        "is_staff": user.is_staff,
        "is_superuser": user.is_superuser,
        "role": role.id if role else None,
        "role_name": role.name if role else None,
    }


@api_view(["GET"])
@permission_classes([requires("customers.view")])
def dashboard_customers(request):
    search = request.query_params.get("search", "").strip()
    users = User.objects.select_related("profile__role").annotate(
        order_count=Count("order", distinct=True),
        spent=Sum("order__total", filter=~Q(order__status="cancelled")),
    )
    if search:
        users = users.filter(
            Q(username__icontains=search)
            | Q(email__icontains=search)
            | Q(first_name__icontains=search)
            | Q(last_name__icontains=search)
            | Q(profile__phone__icontains=search)
        )
    data = []
    for u in users.order_by("-date_joined"):
        profile = getattr(u, "profile", None)
        data.append(
            {
                "id": u.id,
                "username": u.username,
                "name": u.get_full_name() or u.username,
                "email": u.email,
                "phone": profile.phone if profile else None,
                **access_payload(u),
                "date_joined": u.date_joined,
                "last_login": u.last_login,
                "order_count": u.order_count,
                "spent": float(u.spent or 0),
            }
        )
    return Response(data)


@api_view(["PATCH"])
@permission_classes([requires("customers.change")])
def dashboard_customer_update(request, pk):
    """Block/unblock an account ("is_active") or, for owners, set its "role" (null removes access)."""
    user = get_object_or_404(User.objects.select_related("profile__role"), pk=pk)
    if user == request.user:
        return Response(
            {"detail": "You cannot change your own account here."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    owner = request.user.is_superuser
    if not owner and ("role" in request.data or user.is_staff or user.is_superuser):
        return Response({"detail": IsOwner.message}, status=status.HTTP_403_FORBIDDEN)

    if "role" in request.data:
        if user.is_superuser:
            return Response(
                {"detail": "This account is an owner and always has full access."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        role_id = request.data["role"]
        role = None
        if role_id not in (None, ""):
            role = Role.objects.filter(pk=role_id).first() if str(role_id).isdigit() else None
            if not role:
                return Response({"role": "Choose a valid role."}, status=status.HTTP_400_BAD_REQUEST)
        profile, _ = Profile.objects.get_or_create(user=user)
        profile.role = role
        profile.save(update_fields=["role"])
        user.profile = profile
        user.is_staff = role is not None
    if "is_active" in request.data:
        user.is_active = str(request.data["is_active"]).lower() in ("1", "true")
    user.save(update_fields=["is_staff", "is_active"])
    return Response({"id": user.id, **access_payload(user)})


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.annotate(
        staff_count=Count("profiles", filter=Q(profiles__user__is_staff=True))
    ).order_by("name")
    serializer_class = RoleSerializer
    permission_classes = [IsOwner]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "Staff still have this role. Give them another role first."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["get"])
    def catalog(self, request):
        """Everything a role can allow."""
        return Response([{"area": a, "label": label, "actions": acts} for a, label, acts in AREAS])
