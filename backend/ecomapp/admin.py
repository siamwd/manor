from django.contrib import admin

from .models import (
    Carousle,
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

admin.site.site_header = "MANOR Administration"
admin.site.site_title = "MANOR Admin"
admin.site.index_title = "Store management"


class SubCategoryInline(admin.TabularInline):
    model = SubCategory
    extra = 0


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "navbar_title", "slug", "order", "is_active", "created_at")
    list_editable = ("order", "is_active")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [SubCategoryInline]


@admin.register(SubCategory)
class SubCategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "category")
    list_filter = ("category",)
    search_fields = ("name",)


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "sku",
        "category",
        "price",
        "discount_price",
        "stock",
        "is_available",
        "is_new_arrival",
        "is_featured",
        "is_flash_sale",
    )
    list_editable = ("stock", "is_available", "is_new_arrival", "is_featured", "is_flash_sale")
    list_filter = ("is_available", "is_new_arrival", "is_featured", "is_flash_sale", "category")
    search_fields = ("name", "description", "sku")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductImageInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("product", "user", "rating", "is_approved", "created_at")
    list_filter = ("rating", "is_approved")
    list_editable = ("is_approved",)


@admin.register(Carousle)
class CarousleAdmin(admin.ModelAdmin):
    list_display = ("title", "order", "is_active", "created_at", "updated_at")
    list_editable = ("order", "is_active")


class OrderItemInline(admin.TabularInline):
    model = Orderitem
    extra = 0


class OrderPaymentInline(admin.TabularInline):
    model = Orderpayment
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "name", "phone", "total", "paymentmethod", "transaction_id", "status", "payment_status", "created_at")
    list_filter = ("status", "payment_status", "created_at")
    list_editable = ("status", "payment_status")
    search_fields = ("order_number", "user__username", "name", "phone")
    inlines = [OrderItemInline, OrderPaymentInline]


@admin.register(Orderitem)
class OrderitemAdmin(admin.ModelAdmin):
    list_display = ("order", "product_name", "size", "color", "quantity", "price")


@admin.register(PaymentMethod)
class PaymentMethodAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "code", "kind", "account_number", "gateway_enabled", "sort_order", "is_active")
    list_editable = ("sort_order", "is_active")


@admin.register(Orderpayment)
class OrderpaymentAdmin(admin.ModelAdmin):
    list_display = ("order", "payment_method", "payment_status", "paid_at")
    list_filter = ("payment_status", "payment_method")


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ("code", "discount_type", "value", "min_order", "used_count", "usage_limit", "is_active", "expires_at")
    list_editable = ("is_active",)


@admin.register(Subscriber)
class SubscriberAdmin(admin.ModelAdmin):
    list_display = ("email", "created_at")
    search_fields = ("email",)


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "subject", "is_read", "created_at")
    list_filter = ("is_read",)


@admin.register(StoreSettings)
class StoreSettingsAdmin(admin.ModelAdmin):
    list_display = ("__str__", "delivery_charge_inside", "delivery_charge_outside", "free_shipping_threshold")


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ("text", "placement", "order", "is_active")
    list_editable = ("order", "is_active")
    list_filter = ("placement",)


@admin.register(PromoBanner)
class PromoBannerAdmin(admin.ModelAdmin):
    list_display = ("title", "order", "is_active")
    list_editable = ("order", "is_active")


@admin.register(HomeSection)
class HomeSectionAdmin(admin.ModelAdmin):
    list_display = ("__str__", "kind", "source", "limit", "order", "is_active")
    list_editable = ("order", "is_active")
