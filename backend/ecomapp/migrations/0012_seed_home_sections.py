from django.db import migrations

# The home page as it was before sections became editable.
SECTIONS = [
    ("marquee", "", "", 8),
    ("categories", "Shop by category", "Find your fit", 8),
    ("new_arrivals", "Just landed", "New arrivals", 8),
    ("promos", "", "", 8),
    ("flash_sale", "Flash sale", "Today's best deals", 4),
    ("best_sellers", "Customer favourites", "Best sellers", 12),
    ("video", "From the MANOR studio", "Watch our story", 8),
    ("features", "", "", 8),
    ("newsletter", "", "", 8),
]


def seed(apps, schema_editor):
    HomeSection = apps.get_model("ecomapp", "HomeSection")
    for order, (kind, eyebrow, title, limit) in enumerate(SECTIONS):
        HomeSection.objects.get_or_create(
            kind=kind,
            defaults={"eyebrow": eyebrow, "title": title, "limit": limit, "order": order},
        )


class Migration(migrations.Migration):

    dependencies = [
        ("ecomapp", "0011_home_sections"),
    ]

    operations = [
        migrations.RunPython(seed, migrations.RunPython.noop),
    ]
