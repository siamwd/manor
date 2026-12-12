from django.conf import settings
from django.db import migrations

TOPBAR = [
    "Free delivery on orders over ৳3,000",
    "Easy 7-day exchange on all items",
    "Cash on delivery available across Bangladesh",
]
MARQUEE = [
    "Premium fabrics",
    "Tailored fits",
    "Free delivery over ৳3000",
    "7-day exchange",
    "Cash on delivery",
    "Made for everyday",
]
ONLINE = [
    # name, code, kind, description, order
    ("bKash", "bkash", "mobile", "Send money with bKash, then enter your bKash number and transaction ID.", 10),
    ("Nagad", "nagad", "mobile", "Send money with Nagad, then enter your Nagad number and transaction ID.", 20),
    ("Rocket", "rocket", "mobile", "Send money with Rocket, then enter your Rocket number and transaction ID.", 30),
    ("Card", "card", "card", "Visa, Mastercard and American Express.", 40),
]


def forwards(apps, schema_editor):
    StoreSettings = apps.get_model("ecomapp", "StoreSettings")
    Announcement = apps.get_model("ecomapp", "Announcement")
    PaymentMethod = apps.get_model("ecomapp", "PaymentMethod")

    StoreSettings.objects.get_or_create(
        pk=1,
        defaults={
            "delivery_charge_inside": getattr(settings, "DELIVERY_CHARGE_INSIDE", 60),
            "delivery_charge_outside": getattr(settings, "DELIVERY_CHARGE_OUTSIDE", 120),
            "free_shipping_threshold": getattr(settings, "FREE_SHIPPING_THRESHOLD", 3000),
        },
    )

    if not Announcement.objects.exists():
        for i, text in enumerate(TOPBAR):
            Announcement.objects.create(text=text, placement="topbar", order=i)
        for i, text in enumerate(MARQUEE):
            Announcement.objects.create(text=text, placement="marquee", order=i)

    # Existing methods: cash on delivery stays; the old generic "Online Payment"
    # is kept for past orders but hidden, replaced by the specific providers.
    for m in PaymentMethod.objects.all():
        name = m.name.lower()
        if "cash" in name:
            m.code, m.kind, m.sort_order = "cod", "cod", 0
            m.description = m.description or "Pay in cash when your order arrives."
        elif name.startswith("online"):
            m.code, m.kind, m.is_active, m.sort_order = "online", "other", False, 99
        m.save()

    for name, code, kind, description, order in ONLINE:
        if not PaymentMethod.objects.filter(code=code).exists():
            PaymentMethod.objects.create(
                name=name,
                code=code,
                kind=kind,
                description=description,
                sort_order=order,
                is_active=True,
            )


class Migration(migrations.Migration):
    dependencies = [("ecomapp", "0007_storefront_settings_payments")]

    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
