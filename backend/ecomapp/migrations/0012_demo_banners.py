"""Two more home page banners for the demo catalogue.

Free Pexels photos (https://www.pexels.com/license/), stored as full URLs.
Runs only on a database that holds the demo catalogue (SKU MNR-1001).
"""
from django.db import migrations


def pexels(photo_id):
    return (
        f"https://images.pexels.com/photos/{photo_id}/pexels-photo-{photo_id}.jpeg"
        "?auto=compress&w=1920"
    )


BANNERS = [
    # title, subtitle, pexels id, button, link
    ("The Golden Hour Edit", "Sunshine yellow dresses for long summer days.", 5934496,
     "Shop dresses", "/shop"),
    ("Made to Stand Out", "Bold colours, easy silhouettes, all-day comfort.", 5934500,
     "Shop new in", "/shop?sort=newest"),
]


def forwards(apps, schema_editor):
    Product = apps.get_model("ecomapp", "Product")
    Carousle = apps.get_model("ecomapp", "Carousle")

    if not Product.objects.filter(sku="MNR-1001").exists():
        return
    if Carousle.objects.filter(title=BANNERS[0][0]).exists():
        return

    # Show the new banners first, keep the existing ones after them.
    for banner in Carousle.objects.all():
        banner.order += len(BANNERS)
        banner.save(update_fields=["order"])

    for i, (title, subtitle, photo, button, link) in enumerate(BANNERS):
        Carousle.objects.create(
            title=title, subtitle=subtitle, image=pexels(photo),
            button_text=button, link=link, order=i, is_active=True,
        )


class Migration(migrations.Migration):
    dependencies = [("ecomapp", "0011_demo_catalog_more")]

    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
