"""Eight more demo products for the demo catalogue added in 0010.

Images are free Unsplash photos (https://unsplash.com/license), stored as
full URLs; ecomapp.storage.MediaStorage serves those URLs as they are.
Runs only on a database that holds the demo catalogue (SKU MNR-1001), so a
real catalogue is never changed.
"""
from decimal import Decimal

from django.db import migrations
from django.utils.text import slugify


def unsplash(photo_id):
    return f"https://images.unsplash.com/{photo_id}?w=900&h=1125&fit=crop&q=80"


NEW_SUBCATEGORIES = [
    # category, name, image
    ("Men", "Jackets & Hoodies", unsplash("photo-1611312449408-fcece27cdbb7")),
    ("Women", "Dresses", unsplash("photo-1601182282494-fba0fa905e9d")),
    ("Women", "Sarees", unsplash("photo-1610030469983-98e550d6193c")),
    ("Accessories", "Bags", unsplash("photo-1691480150204-66dd1eb77391")),
    ("Accessories", "Footwear", unsplash("photo-1544441892-794166f1e3be")),
    ("Accessories", "Eyewear", unsplash("photo-1589642380614-4a8c2147b857")),
]

PRODUCTS = [
    # name, subcategory, image, gallery, price, discount, sizes, colors, stock,
    # new, featured, flash, fabric, description
    ("Vintage Denim Trucker Jacket", "Jackets & Hoodies", "photo-1611312449408-fcece27cdbb7", [],
     3950, 3290, "M,L,XL,XXL", "Indigo", 18, True, True, True,
     "100% cotton denim, 12 oz",
     "Classic trucker jacket in rinsed indigo denim with a contrast corduroy collar."),
    ("Cloud White Pullover Hoodie", "Jackets & Hoodies", "photo-1620799140188-3b2a02fd9a77", [],
     2450, None, "S,M,L,XL,XXL", "White", 30, True, True, False,
     "Brushed cotton fleece, 320 GSM",
     "Soft brushed-fleece hoodie with a roomy hood and kangaroo pocket."),
    ("Ditsy Floral Midi Dress", "Dresses", "photo-1601182282494-fba0fa905e9d", [],
     3250, 2790, "S,M,L,XL", "Blue Floral", 14, True, True, True,
     "Viscose crepe",
     "Flowy long-sleeve midi dress in a delicate floral print with a gathered waist."),
    ("Royal Purple Silk Saree", "Sarees", "photo-1610030469983-98e550d6193c",
     ["photo-1679006831648-7c9ea12e5807"],
     8950, 7990, "Free size", "Purple/Gold", 8, True, True, False,
     "Silk blend with zari border, blouse piece included",
     "Rich silk saree with a woven golden border and pallu, made for festive occasions."),
    ("Kids Everyday Graphic Tee", "Kids Wear", "photo-1780504863628-1657131dcffb", [],
     690, 590, "4-5Y,6-7Y,8-9Y,10-11Y", "Blue", 40, True, True, False,
     "100% soft cotton",
     "Comfy crew-neck tee with a bold front print, easy to wash and wear every day."),
    ("Classic Leather Satchel", "Bags", "photo-1691480150204-66dd1eb77391", [],
     5450, 4690, "", "Tan Brown", 12, True, True, True,
     "Genuine leather, fabric lining",
     "Structured top-handle satchel with buckle details and a detachable shoulder strap."),
    ("Everyday White Sneakers", "Footwear", "photo-1544441892-794166f1e3be", [],
     3650, None, "39,40,41,42,43,44", "White/Grey", 20, True, True, False,
     "Leather upper, rubber sole",
     "Clean low-top leather sneakers that go with everything, from denim to chinos."),
    ("Gold Aviator Sunglasses", "Eyewear", "photo-1589642380614-4a8c2147b857", [],
     1850, 1490, "", "Gold/Brown", 25, True, False, True,
     "Metal frame, UV400 gradient lenses",
     "Lightweight gold-tone aviators with brown gradient lenses and full UV protection."),
]


def forwards(apps, schema_editor):
    Category = apps.get_model("ecomapp", "Category")
    SubCategory = apps.get_model("ecomapp", "SubCategory")
    Product = apps.get_model("ecomapp", "Product")
    ProductImage = apps.get_model("ecomapp", "ProductImage")

    if not Product.objects.filter(sku="MNR-1001").exists():
        return

    subs = {s.name: s for s in SubCategory.objects.all()}
    for cat_name, name, image in NEW_SUBCATEGORIES:
        if name in subs:
            continue
        category = Category.objects.filter(name=cat_name).first()
        subs[name] = SubCategory.objects.create(category=category, name=name, image=image)

    start = Product.objects.count()
    for i, row in enumerate(PRODUCTS):
        (name, sub, photo, gallery, price, discount, sizes, colors, stock,
         new, featured, flash, fabric, description) = row
        if Product.objects.filter(name=name).exists() or sub not in subs:
            continue
        product = Product.objects.create(
            name=name,
            slug=slugify(name),
            sku=f"MNR-{1101 + i}",
            category=subs[sub],
            image=unsplash(photo),
            description=description,
            fabric=fabric,
            care="Gentle wash, do not bleach, iron on low heat." if sizes else "",
            price=Decimal(price),
            discount_price=Decimal(discount) if discount else None,
            sizes=sizes,
            colors=colors,
            stock=stock,
            is_new_arrival=new,
            is_featured=featured,
            is_flash_sale=flash,
            order=start + i,
            is_available=True,
        )
        for j, extra in enumerate(gallery):
            ProductImage.objects.create(product=product, image=unsplash(extra), order=j)


class Migration(migrations.Migration):
    dependencies = [("ecomapp", "0010_demo_catalog")]

    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
