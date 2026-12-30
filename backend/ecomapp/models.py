import uuid
from decimal import Decimal

from django.contrib.auth.models import User
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


def unique_slug(instance, value, field="slug"):
    """Build a slug from value that is unique for the instance's model."""
    base = slugify(value)[:200] or uuid.uuid4().hex[:8]
    slug = base
    model = type(instance)
    n = 1
    while model.objects.filter(**{field: slug}).exclude(pk=instance.pk).exists():
        n += 1
        slug = f"{base}-{n}"
    return slug


class Category(models.Model):
    name = models.CharField(max_length=30, unique=True)
    navbar_title = models.CharField(max_length=30, unique=True, null=True, blank=True)
    slug = models.SlugField(unique=True, blank=True, null=True)
    image = models.ImageField(upload_to="category/", blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "id"]
        verbose_name_plural = "Categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class SubCategory(models.Model):
    category = models.ForeignKey(
        Category,
        on_delete=models.CASCADE,
        related_name="subcategories",
        null=True,
        blank=True,
    )
    name = models.CharField(max_length=100)
    image = models.ImageField(upload_to="subcategories/", blank=True, null=True)

    class Meta:
        ordering = ["id"]
        verbose_name_plural = "Sub categories"

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=255, unique=True, blank=True, null=True)
    sku = models.CharField(max_length=40, blank=True, null=True)
    # Product.category points to a SubCategory (kept for compatibility).
    category = models.ForeignKey(SubCategory, on_delete=models.CASCADE, null=True, blank=True)
    image = models.ImageField(upload_to="products/")
    description = models.TextField(blank=True, null=True)
    fabric = models.CharField(max_length=200, blank=True, null=True)
    care = models.TextField(blank=True, null=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    discount_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    # Comma separated lists, e.g. "S,M,L,XL" and "Black,White"
    sizes = models.CharField(max_length=200, blank=True, default="")
    colors = models.CharField(max_length=200, blank=True, default="")
    is_new_arrival = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False)
    is_flash_sale = models.BooleanField(default=False)
    stock = models.PositiveIntegerField(default=0)
    order = models.PositiveIntegerField(default=0)
    is_available = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.name)
        if not self.sku:
            self.sku = f"MNR-{uuid.uuid4().hex[:6].upper()}"
        super().save(*args, **kwargs)

    @property
    def final_price(self):
        if self.discount_price and self.discount_price < self.price:
            return self.discount_price
        return self.price

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="products/gallery/")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"Image of {self.product.name}"


class Review(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comment = models.TextField(blank=True, default="")
    is_approved = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("product", "user")

    def __str__(self):
        return f"{self.user} on {self.product} ({self.rating})"


class NewArrival(models.Model):
    products = models.ManyToManyField("Product", related_name="new_arrivals", blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"New Arrival #{self.id}"


class Carousle(models.Model):
    title = models.CharField(max_length=200, null=True, blank=True)
    subtitle = models.TextField(null=True, blank=True)
    image = models.ImageField(upload_to="carousle/")
    button_text = models.CharField(max_length=40, blank=True, default="Shop now")
    link = models.CharField(max_length=255, blank=True, default="/shop")
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "-created_at"]
        verbose_name = "Banner"

    def __str__(self):
        return self.title or f"Banner #{self.pk}"


class Coupon(models.Model):
    TYPE_CHOICES = (("percent", "Percent"), ("fixed", "Fixed amount"))

    code = models.CharField(max_length=30, unique=True)
    discount_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default="percent")
    value = models.DecimalField(max_digits=10, decimal_places=2)
    min_order = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    max_discount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    usage_limit = models.PositiveIntegerField(null=True, blank=True)
    used_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def evaluate(self, subtotal):
        """Return (discount, error) for the given subtotal."""
        subtotal = Decimal(subtotal)
        if not self.is_active:
            return Decimal("0"), "This coupon is not active."
        if self.expires_at and self.expires_at < timezone.now():
            return Decimal("0"), "This coupon has expired."
        if self.usage_limit is not None and self.used_count >= self.usage_limit:
            return Decimal("0"), "This coupon has reached its usage limit."
        if subtotal < self.min_order:
            return Decimal("0"), f"Minimum order for this coupon is ৳{self.min_order:.0f}."
        if self.discount_type == "percent":
            discount = (subtotal * self.value / Decimal("100")).quantize(Decimal("0.01"))
        else:
            discount = self.value
        if self.max_discount is not None:
            discount = min(discount, self.max_discount)
        return min(discount, subtotal), None

    def __str__(self):
        return self.code


class Order(models.Model):
    STATUS_CHOICES = (
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("processing", "Processing"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    )
    PAYMENT_STATUS_CHOICES = (
        ("unpaid", "Unpaid"),
        ("paid", "Paid"),
        ("refunded", "Refunded"),
    )

    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True, default="")
    address = models.TextField()
    city = models.CharField(max_length=100)
    note = models.TextField(blank=True, default="")
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    delivery_charge = models.DecimalField(max_digits=10, decimal_places=2)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    coupon_code = models.CharField(max_length=30, blank=True, default="")
    total = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    payment_status = models.CharField(
        max_length=20, choices=PAYMENT_STATUS_CHOICES, default="unpaid"
    )
    order_number = models.CharField(max_length=30, unique=True, blank=True)
    paymentmethod = models.ForeignKey("PaymentMethod", on_delete=models.PROTECT)
    payment_phone = models.CharField(max_length=20, blank=True, default="")
    transaction_id = models.CharField(max_length=100, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = f"ORD-{uuid.uuid4().hex[:10].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.order_number} by {self.user or self.name}"

    class Meta:
        ordering = ["-created_at"]


class Orderitem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True)
    product_name = models.CharField(max_length=100, blank=True, default="")
    size = models.CharField(max_length=20, blank=True, default="")
    color = models.CharField(max_length=30, blank=True, default="")
    quantity = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=10, decimal_places=2)

    def save(self, *args, **kwargs):
        if not self.product_name and self.product_id:
            self.product_name = self.product.name
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.product_name} order {self.order.order_number} quantity {self.quantity}"


class PaymentMethod(models.Model):
    KIND_CHOICES = (
        ("cod", "Cash on delivery"),
        ("mobile", "Mobile banking (bKash, Nagad, Rocket…)"),
        ("card", "Card"),
        ("other", "Other"),
    )
    ACCOUNT_TYPE_CHOICES = (
        ("personal", "Personal"),
        ("agent", "Agent"),
        ("merchant", "Merchant"),
    )

    name = models.CharField(max_length=50)
    # Stable identifier used by payment gateways: cod, bkash, nagad, rocket, card…
    code = models.SlugField(max_length=30, blank=True, default="")
    kind = models.CharField(max_length=10, choices=KIND_CHOICES, default="other")
    description = models.TextField(blank=True, null=True)
    # Optional brand logo shown on the checkout tile; a built-in mark is used otherwise.
    logo = models.ImageField(upload_to="payment_logos/", blank=True, null=True)
    account_number = models.CharField(max_length=30, blank=True, default="")
    account_type = models.CharField(
        max_length=10, choices=ACCOUNT_TYPE_CHOICES, blank=True, default="personal"
    )
    # When a gateway is connected for this method, customers pay through it
    # instead of sending money manually and entering a transaction ID.
    gateway_enabled = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order", "id"]

    @property
    def is_online(self):
        return self.kind in ("mobile", "card")

    def __str__(self):
        return self.name


class Orderpayment(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE)
    payment_method = models.ForeignKey(PaymentMethod, on_delete=models.CASCADE)
    payment_status = models.CharField(max_length=50)
    transaction_id = models.CharField(max_length=100, blank=True, default="")
    paid_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.order.order_number} by {self.payment_method} status {self.payment_status}"


class StoreSettings(models.Model):
    """Single row of store-wide settings editable from the dashboard."""

    delivery_charge_inside = models.PositiveIntegerField(default=60)
    delivery_charge_outside = models.PositiveIntegerField(default=120)
    # 0 turns free delivery off.
    free_shipping_threshold = models.PositiveIntegerField(default=3000)
    support_phone = models.CharField(max_length=30, blank=True, default="+880 1700-000000")
    support_email = models.EmailField(blank=True, default="hello@manor.com.bd")
    youtube_video_url = models.URLField(max_length=500, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Store settings"
        verbose_name_plural = "Store settings"

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return "Store settings"


class Announcement(models.Model):
    PLACEMENT_CHOICES = (
        ("topbar", "Top announcement bar"),
        ("marquee", "Scrolling text strip"),
    )

    text = models.CharField(max_length=160)
    link = models.CharField(max_length=255, blank=True, default="")
    placement = models.CharField(max_length=10, choices=PLACEMENT_CHOICES, default="topbar")
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["placement", "order", "id"]

    def __str__(self):
        return self.text


class PromoBanner(models.Model):
    """Image promo blocks shown on the home page (below new arrivals)."""

    eyebrow = models.CharField(max_length=60, blank=True, default="")
    title = models.CharField(max_length=120)
    subtitle = models.CharField(max_length=200, blank=True, default="")
    image = models.ImageField(upload_to="promos/")
    button_text = models.CharField(max_length=40, blank=True, default="Discover")
    link = models.CharField(max_length=255, blank=True, default="/shop")
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "-created_at"]

    def __str__(self):
        return self.title


class HomeSection(models.Model):
    """One movable block of the home page (everything below the hero slider)."""

    CUSTOM = "custom"
    KIND_CHOICES = (
        ("marquee", "Scrolling text strip"),
        ("categories", "Shop by category"),
        ("new_arrivals", "New arrivals"),
        ("promos", "Promo banners"),
        ("flash_sale", "Flash sale"),
        ("best_sellers", "Best sellers"),
        ("video", "Homepage video"),
        ("features", "Store features"),
        ("newsletter", "Newsletter"),
        (CUSTOM, "Custom product section"),
    )
    PRODUCT_KINDS = ("new_arrivals", "flash_sale", "best_sellers", CUSTOM)
    SOURCE_CHOICES = (
        ("auto", "Automatic"),  # built-in sections only
        ("manual", "Hand-picked products"),
        ("category", "Products of a category"),
        ("newest", "Newest products"),
        ("popular", "Most sold products"),
        ("on_sale", "Discounted products"),
        ("featured", "Featured products"),
    )

    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default=CUSTOM)
    eyebrow = models.CharField(max_length=60, blank=True, default="")
    title = models.CharField(max_length=120, blank=True, default="")
    source = models.CharField(max_length=10, choices=SOURCE_CHOICES, default="auto")
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True)
    # Ordered product ids, used when source is "manual".
    product_ids = models.JSONField(default=list, blank=True)
    # Number of products shown when they are not hand-picked.
    limit = models.PositiveSmallIntegerField(
        default=8, validators=[MinValueValidator(1), MaxValueValidator(48)]
    )
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.title or self.get_kind_display()


class Subscriber(models.Model):
    email = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.email


class ContactMessage(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=200, blank=True, default="")
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name}: {self.subject}"


class Cart(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="cart")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username}'s Cart"


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        unique_together = ("cart", "product")

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"
