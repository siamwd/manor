import uuid

from django.db import migrations
from django.utils.text import slugify


def unique(model, base, pk, field="slug"):
    base = slugify(base)[:200] or uuid.uuid4().hex[:8]
    slug, n = base, 1
    while model.objects.filter(**{field: slug}).exclude(pk=pk).exists():
        n += 1
        slug = f"{base}-{n}"
    return slug


def forwards(apps, schema_editor):
    Category = apps.get_model("ecomapp", "Category")
    Product = apps.get_model("ecomapp", "Product")
    Orderitem = apps.get_model("ecomapp", "Orderitem")

    for c in Category.objects.filter(slug__isnull=True) | Category.objects.filter(slug=""):
        c.slug = unique(Category, c.name, c.pk)
        c.save(update_fields=["slug"])

    for p in Product.objects.all():
        changed = []
        if not p.slug:
            p.slug = unique(Product, p.name, p.pk)
            changed.append("slug")
        if not p.sku:
            p.sku = f"MNR-{uuid.uuid4().hex[:6].upper()}"
            changed.append("sku")
        if not p.sizes:
            p.sizes = "S,M,L,XL"
            changed.append("sizes")
        if changed:
            p.save(update_fields=changed)

    for item in Orderitem.objects.filter(product_name="").select_related("product"):
        if item.product_id:
            item.product_name = item.product.name
            item.save(update_fields=["product_name"])


class Migration(migrations.Migration):
    dependencies = [
        ("ecomapp", "0005_contactmessage_coupon_subscriber_and_more"),
    ]

    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
