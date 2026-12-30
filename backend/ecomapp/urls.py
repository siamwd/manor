from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CarousleViewSet,
    CartItemViewSet,
    CartViewSet,
    CategoryViewSet,
    ContactMessageViewSet,
    CouponViewSet,
    OrderItemViewSet,
    OrderPaymentViewSet,
    OrderViewSet,
    PaymentMethodViewSet,
    ProductViewSet,
    ReviewViewSet,
    SubCategoryViewswt,
    SubscriberViewSet,
    dashboard_customer_update,
    dashboard_customers,
    dashboard_stats,
    store_config,
    AnnouncementViewSet,
    PromoBannerViewSet,
    HomeSectionViewSet,
    RoleViewSet,
)

router = DefaultRouter()

router.register("categories", CategoryViewSet, basename="category")
router.register("products", ProductViewSet, basename="product")
router.register("carousels", CarousleViewSet, basename="carousle")
router.register("orders", OrderViewSet, basename="order")
router.register("order-items", OrderItemViewSet, basename="orderitem")
router.register("payment-methods", PaymentMethodViewSet, basename="paymentmethod")
router.register("order-payments", OrderPaymentViewSet)
router.register("subcategory", SubCategoryViewswt)
router.register("reviews", ReviewViewSet)
router.register("coupons", CouponViewSet)
router.register("subscribers", SubscriberViewSet)
router.register("contact", ContactMessageViewSet)
router.register("announcements", AnnouncementViewSet, basename="announcement")
router.register("promos", PromoBannerViewSet, basename="promo")
router.register("home-sections", HomeSectionViewSet, basename="homesection")
router.register("roles", RoleViewSet, basename="role")
router.register("cart", CartViewSet, basename="cart")
router.register("cart-items", CartItemViewSet, basename="cartitem")

urlpatterns = [
    path("store-config/", store_config, name="store-config"),
    path("dashboard/stats/", dashboard_stats, name="dashboard-stats"),
    path("dashboard/customers/", dashboard_customers, name="dashboard-customers"),
    path(
        "dashboard/customers/<int:pk>/",
        dashboard_customer_update,
        name="dashboard-customer-update",
    ),
    path("", include(router.urls)),
]
