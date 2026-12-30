import re
from urllib.parse import parse_qs, urlsplit

from rest_framework import serializers

from accounts.models import Role
from accounts.roles import ALL_PERMISSIONS

from .models import (
    Carousle,
    Cart,
    CartItem,
    Category,
    ContactMessage,
    Coupon,
    NewArrival,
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


def split_list(value):
    return [v.strip() for v in (value or "").split(",") if v.strip()]


class SubCategorySerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = SubCategory
        fields = ["id", "name", "image", "category", "category_name", "product_count"]

    def get_product_count(self, obj):
        return obj.product_set.filter(is_available=True).count()


class CategorySerializer(serializers.ModelSerializer):
    subcategories = SubCategorySerializer(many=True, read_only=True)
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "navbar_title",
            "slug",
            "image",
            "description",
            "order",
            "is_active",
            "subcategories",
            "product_count",
        ]
        read_only_fields = ["slug"]

    def get_product_count(self, obj):
        return Product.objects.filter(category__category=obj, is_available=True).count()


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image", "order"]


class ProductSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    subcategory_name = serializers.CharField(source="category.name", read_only=True)
    category_id = serializers.IntegerField(source="category.category_id", read_only=True)
    category_name = serializers.CharField(source="category.category.name", read_only=True)
    final_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    discount_percent = serializers.SerializerMethodField()
    size_list = serializers.SerializerMethodField()
    color_list = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()
    # Extra gallery images can be uploaded with the product as "gallery".
    gallery = serializers.ListField(
        child=serializers.ImageField(), write_only=True, required=False
    )

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "sku",
            "category",
            "subcategory_name",
            "category_id",
            "category_name",
            "image",
            "images",
            "gallery",
            "description",
            "fabric",
            "care",
            "price",
            "discount_price",
            "final_price",
            "discount_percent",
            "sizes",
            "colors",
            "size_list",
            "color_list",
            "is_new_arrival",
            "is_featured",
            "is_flash_sale",
            "stock",
            "order",
            "is_available",
            "rating",
            "review_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["slug", "created_at", "updated_at"]

    def get_discount_percent(self, obj):
        if obj.discount_price and obj.discount_price < obj.price and obj.price:
            return round((1 - obj.discount_price / obj.price) * 100)
        return 0

    def get_size_list(self, obj):
        return split_list(obj.sizes)

    def get_color_list(self, obj):
        return split_list(obj.colors)

    def _approved(self, obj):
        return [r for r in obj.reviews.all() if r.is_approved]

    def get_rating(self, obj):
        reviews = self._approved(obj)
        if not reviews:
            return 0
        return round(sum(r.rating for r in reviews) / len(reviews), 1)

    def get_review_count(self, obj):
        return len(self._approved(obj))

    def validate(self, attrs):
        price = attrs.get("price", getattr(self.instance, "price", None))
        discount = attrs.get("discount_price", getattr(self.instance, "discount_price", None))
        if price is not None and discount is not None and discount >= price:
            raise serializers.ValidationError(
                {"discount_price": "Discount price must be lower than the regular price."}
            )
        return attrs

    def _save_gallery(self, product, gallery):
        start = product.images.count()
        for i, img in enumerate(gallery or []):
            ProductImage.objects.create(product=product, image=img, order=start + i)

    def create(self, validated_data):
        gallery = validated_data.pop("gallery", [])
        product = super().create(validated_data)
        self._save_gallery(product, gallery)
        return product

    def update(self, instance, validated_data):
        gallery = validated_data.pop("gallery", [])
        product = super().update(instance, validated_data)
        self._save_gallery(product, gallery)
        return product


class ReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id",
            "product",
            "product_name",
            "user",
            "user_name",
            "rating",
            "comment",
            "is_approved",
            "created_at",
        ]
        read_only_fields = ["user", "is_approved", "created_at"]

    def get_user_name(self, obj):
        full = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full or obj.user.username


class NewArrivalSerializer(serializers.ModelSerializer):
    products = ProductSerializer(many=True, read_only=True)

    class Meta:
        model = NewArrival
        fields = ["id", "products", "created_at"]


class CarousleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Carousle
        fields = "__all__"


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = "__all__"
        read_only_fields = ["used_count", "created_at"]

    def validate_code(self, value):
        return value.strip().upper()

    def validate(self, attrs):
        kind = attrs.get("discount_type", getattr(self.instance, "discount_type", "percent"))
        value = attrs.get("value", getattr(self.instance, "value", 0))
        if value is not None and value <= 0:
            raise serializers.ValidationError({"value": "Discount must be greater than zero."})
        if kind == "percent" and value is not None and value > 100:
            raise serializers.ValidationError({"value": "A percentage discount can't exceed 100%."})
        return attrs


class OrderItemSerializer(serializers.ModelSerializer):
    product_image = serializers.SerializerMethodField()
    product_slug = serializers.CharField(source="product.slug", read_only=True)

    class Meta:
        model = Orderitem
        fields = [
            "id",
            "order",
            "product",
            "product_name",
            "product_slug",
            "product_image",
            "size",
            "color",
            "quantity",
            "price",
        ]

    def get_product_image(self, obj):
        if obj.product and obj.product.image:
            request = self.context.get("request")
            url = obj.product.image.url
            return request.build_absolute_uri(url) if request else url
        return None


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payment_method_name = serializers.CharField(source="paymentmethod.name", read_only=True)
    payment_method_kind = serializers.CharField(source="paymentmethod.kind", read_only=True)
    customer = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = "__all__"
        read_only_fields = [
            "user",
            "order_number",
            "subtotal",
            "delivery_charge",
            "discount",
            "total",
            "created_at",
            "updated_at",
        ]

    def get_customer(self, obj):
        if obj.user:
            return obj.user.get_full_name() or obj.user.username
        return None

    def get_item_count(self, obj):
        return sum(i.quantity for i in obj.items.all())


class CheckoutItemSerializer(serializers.Serializer):
    product = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, max_value=50)
    size = serializers.CharField(required=False, allow_blank=True, default="")
    color = serializers.CharField(required=False, allow_blank=True, default="")


class CheckoutSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    phone = serializers.CharField(max_length=20)
    email = serializers.EmailField(required=False, allow_blank=True, default="")
    address = serializers.CharField()
    city = serializers.CharField(max_length=100)
    note = serializers.CharField(required=False, allow_blank=True, default="")
    delivery_zone = serializers.ChoiceField(choices=["inside", "outside"], default="inside")
    paymentmethod = serializers.IntegerField()
    coupon_code = serializers.CharField(required=False, allow_blank=True, default="")
    payment_phone = serializers.CharField(required=False, allow_blank=True, default="", max_length=20)
    transaction_id = serializers.CharField(required=False, allow_blank=True, default="", max_length=100)
    items = CheckoutItemSerializer(many=True)

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError("Your bag is empty.")
        return items


class PaymentMethodSerializer(serializers.ModelSerializer):
    is_online = serializers.BooleanField(read_only=True)

    class Meta:
        model = PaymentMethod
        fields = "__all__"

    def validate_code(self, value):
        return value.strip().lower()

    def to_internal_value(self, data):
        # multipart forms send "" to clear the logo; treat it as null
        if hasattr(data, "get") and data.get("logo") == "":
            data = data.copy()
            data["logo"] = None
        return super().to_internal_value(data)


class StoreSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        exclude = ["id"]
        read_only_fields = ["updated_at"]

    def validate_youtube_video_url(self, value):
        if not value:
            return value

        parsed = urlsplit(value)
        if parsed.scheme not in {"http", "https"}:
            raise serializers.ValidationError("Enter a valid YouTube video URL.")
        hostname = (parsed.hostname or "").lower()
        video_id = None
        if hostname in {"youtu.be", "www.youtu.be"}:
            video_id = parsed.path.strip("/").split("/")[0]
        elif hostname in {
            "youtube.com",
            "www.youtube.com",
            "m.youtube.com",
            "youtube-nocookie.com",
            "www.youtube-nocookie.com",
        }:
            if parsed.path == "/watch":
                video_id = parse_qs(parsed.query).get("v", [""])[0]
            else:
                match = re.match(r"^/(?:embed|shorts|live)/([^/]+)", parsed.path)
                if match:
                    video_id = match.group(1)

        if not video_id or not re.fullmatch(r"[\w-]{11}", video_id):
            raise serializers.ValidationError("Enter a valid YouTube video URL.")
        return value


class AnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Announcement
        fields = "__all__"
        read_only_fields = ["created_at"]


class PromoBannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromoBanner
        fields = "__all__"
        read_only_fields = ["created_at"]


class HomeSectionSerializer(serializers.ModelSerializer):
    MAX_PRODUCTS = 48

    product_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1), required=False, max_length=MAX_PRODUCTS
    )
    category_slug = serializers.CharField(source="category.slug", read_only=True, default=None)

    class Meta:
        model = HomeSection
        fields = [
            "id",
            "kind",
            "eyebrow",
            "title",
            "source",
            "category",
            "category_slug",
            "product_ids",
            "limit",
            "is_active",
            "order",
        ]
        # Position is changed through the reorder endpoint.
        read_only_fields = ["kind", "order"]

    def validate_product_ids(self, value):
        # Keep the chosen order; drop duplicates and products deleted meanwhile.
        existing = set(Product.objects.filter(id__in=value).values_list("id", flat=True))
        return [pk for pk in dict.fromkeys(value) if pk in existing]

    def validate(self, attrs):
        def current(field, default):
            return attrs.get(field, getattr(self.instance, field, default))

        kind = getattr(self.instance, "kind", HomeSection.CUSTOM)
        if kind == HomeSection.CUSTOM and not current("title", "").strip():
            raise serializers.ValidationError({"title": "Give the section a title."})

        if self.instance is None or {"source", "category", "product_ids"} & attrs.keys():
            source = current("source", "auto")
            if source == "auto" and kind == HomeSection.CUSTOM:
                raise serializers.ValidationError({"source": "Choose which products to show."})
            if source == "category" and not current("category", None):
                raise serializers.ValidationError({"category": "Choose a category."})
            if source == "manual" and not current("product_ids", []):
                raise serializers.ValidationError({"product_ids": "Select at least one product."})
        return attrs


class RoleSerializer(serializers.ModelSerializer):
    permissions = serializers.ListField(
        child=serializers.ChoiceField(choices=ALL_PERMISSIONS), allow_empty=False
    )
    staff_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Role
        fields = ["id", "name", "permissions", "staff_count"]

    def validate_permissions(self, value):
        # Adding, editing or deleting something requires seeing it.
        wanted = set(value) | {f"{p.split('.')[0]}.view" for p in value}
        return [p for p in ALL_PERMISSIONS if p in wanted]


class OrderPaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Orderpayment
        fields = "__all__"


class SubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subscriber
        fields = ["id", "email", "created_at"]


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = "__all__"
        read_only_fields = ["is_read", "created_at"]


class CartSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cart
        fields = "__all__"
        read_only_fields = ["user"]


class CartItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = CartItem
        fields = "__all__"
