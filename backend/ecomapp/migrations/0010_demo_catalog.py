"""Demo catalogue for a fresh database (e.g. the Vercel/Neon deployment).

Uses the images committed in backend/media/. Does nothing if the database
already has products, so an existing local catalogue is never touched.
"""
from decimal import Decimal

from django.db import migrations
from django.utils.text import slugify

CATEGORIES = [
    # name, navbar title, image, description
    ("Men", "Men", "category/images_6.jpeg", "Suits, shirts and everyday tees."),
    ("Women", "Women", "category/images_7.jpeg", "Kurtis, salwar sets and easy co-ords."),
    ("Kids", "Kids", "category/images_9.jpeg", "Playful, comfortable clothing for little ones."),
    ("Accessories", "Accessories", "products/image4.webp", "Watches and fragrances to finish the look."),
]

SUBCATEGORIES = [
    # category, name, image
    ("Men", "T-Shirts", "subcategories/download_3.jpeg"),
    ("Men", "Shirts", "products/de21c64919a075eb21df7c61fdea53be.jpg_400x400q75.avif"),
    ("Women", "Salwar Kameez", "products/images_13.jpeg"),
    ("Women", "Tops & Sets", "products/images_14.jpeg"),
    ("Kids", "Kids Wear", "category/images_8.jpeg"),
    ("Accessories", "Watches", "products/image4.webp"),
    ("Accessories", "Fragrances", "subcategories/images_10.jpeg"),
]

TEE_SIZES = "S,M,L,XL,XXL"
WOMEN_SIZES = "S,M,L,XL"

PRODUCTS = [
    # name, subcategory, image, gallery, price, discount, sizes, colors, stock,
    # new, featured, flash, fabric, description
    ("Streetlamp Graphic Tee", "T-Shirts", "products/62fe456e1932d-square.jpg", [],
     1250, 990, TEE_SIZES, "Steel Blue", 40, True, True, False,
     "100% combed cotton, 180 GSM",
     "Soft premium cotton tee with a minimal streetlamp graphic. Regular fit for everyday wear."),
    ("Fuel For The Soul Tee", "T-Shirts", "products/image6.webp", [],
     1150, None, TEE_SIZES, "Black", 35, True, False, False,
     "100% combed cotton, 180 GSM",
     "Bold front print on a heavyweight black tee with contrast shoulder stripes."),
    ("Tiger Print Oversized Tee", "T-Shirts", "products/images_2.jpeg", [],
     1450, 1190, TEE_SIZES, "Green", 25, True, True, True,
     "Cotton jersey, drop shoulder",
     "Relaxed oversized fit with a large tiger artwork on the back."),
    ("Essential Black Crew Tee", "T-Shirts", "subcategories/download_3.jpeg", [],
     790, None, TEE_SIZES, "Black,White", 60, False, True, False,
     "100% cotton",
     "The everyday basic: clean crew neck, soft hand feel, holds its shape wash after wash."),
    ("Maroon Satin Shirt", "Shirts", "products/de21c64919a075eb21df7c61fdea53be.jpg_400x400q75.avif", [],
     1890, 1590, "M,L,XL,XXL", "Maroon", 20, True, True, True,
     "Satin-finish poly cotton",
     "A smart full-sleeve shirt with a subtle sheen, made for evenings out."),
    ("Royal Blue Double-Breasted Suit", "Shirts", "category/images_6.jpeg", ["category/images_6_iq0juJY.jpeg"],
     12500, 10990, "38,40,42,44", "Royal Blue", 8, False, True, False,
     "Wool blend",
     "Tailored double-breasted suit with peak lapels for weddings and formal events."),
    ("Embroidered Maroon Salwar Kameez", "Salwar Kameez", "products/5e21d223d1978dfebe2787ade3e4cab9.jpg_400x400q75.avif", [],
     3450, 2890, WOMEN_SIZES, "Maroon", 15, True, True, True,
     "Cotton lawn with embroidery",
     "Three-piece set with an all-over embroidered kameez, matching trousers and dupatta."),
    ("Plum Banarasi Dupatta Set", "Salwar Kameez", "products/images_13.jpeg", [],
     4850, None, WOMEN_SIZES, "Plum", 10, True, True, False,
     "Silk blend with Banarasi dupatta",
     "Festive straight-cut kurta set paired with a woven Banarasi dupatta."),
    ("Bottle Green Kurti & Palazzo", "Tops & Sets", "products/image3.png", [],
     2650, 2290, WOMEN_SIZES, "Bottle Green", 18, True, False, True,
     "Viscose rayon",
     "Easy everyday kurti with printed palazzo pants. Breathable and comfortable."),
    ("Navy Co-ord Set", "Tops & Sets", "products/S9d359c9659a94013a965837db3379e96E.jpg_400x400q75.avif", [],
     2350, None, WOMEN_SIZES, "Navy", 22, True, False, False,
     "Cotton slub",
     "Relaxed tunic and straight trouser co-ord with delicate neckline detail."),
    ("Ivory Drape Blouse", "Tops & Sets", "products/images_14.jpeg", [],
     1990, 1690, WOMEN_SIZES, "Ivory", 16, False, True, False,
     "Crepe",
     "Fluid ivory blouse with a soft V-neck and relaxed sleeves."),
    ("Printed Blouse & Trouser Set", "Tops & Sets", "category/images_7.jpeg", ["category/images_7_lsRdnqD.jpeg"],
     3150, None, WOMEN_SIZES, "Beige,Brown", 12, False, False, False,
     "Georgette top, cotton blend trouser",
     "Tie-neck printed blouse paired with tailored trousers, office to evening."),
    ("Kids Colour Play Frock", "Kids Wear", "category/images_9.jpeg", [],
     1150, 950, "2-3Y,4-5Y,6-7Y", "Pink", 20, True, False, True,
     "Soft cotton",
     "Bright, comfortable cotton frock that's easy to wash after a day of play."),
    ("Chrono Steel Watch - Blue Dial", "Watches", "products/S28533a8178cb438a9999aaa2a5077638A.jpg_400x400q75.avif", [],
     4500, 3690, "", "Silver/Blue", 14, True, True, True,
     "Stainless steel, quartz movement",
     "Two-tone steel bracelet watch with a sunray blue dial and date window."),
    ("Classic Steel Watch - Black Dial", "Watches", "products/image4.webp", [],
     4200, None, "", "Silver/Black", 14, False, True, False,
     "Stainless steel, quartz movement",
     "Elegant gold-accented steel watch with a black dial and luminous hands."),
    ("Sport Smart Watch", "Watches", "products/images_1.jpeg", [],
     2200, 1790, "", "Sky Blue", 30, True, False, True,
     "Silicone strap, LED display",
     "Digital LED watch with a breathable silicone strap. Light and water resistant."),
    ("Midnight Eau de Parfum 100ml", "Fragrances", "products/images_10.jpeg", ["products/images_10_62FK2Vh.jpeg"],
     6500, 5900, "", "", 10, True, True, False,
     "Eau de parfum, 100ml",
     "Fresh, woody fragrance with peppery top notes and a long-lasting finish."),
]

BANNERS = [
    ("The Festive Edit", "Wedding and festive wear for the whole family.", "carousle/2-2.jpg",
     "Shop festive", "/shop"),
    ("The Great Fashion Collection", "New styles every week. Free delivery over ৳3,000.", "carousle/carousel.jpeg",
     "Shop new in", "/shop"),
]


def forwards(apps, schema_editor):
    Category = apps.get_model("ecomapp", "Category")
    SubCategory = apps.get_model("ecomapp", "SubCategory")
    Product = apps.get_model("ecomapp", "Product")
    ProductImage = apps.get_model("ecomapp", "ProductImage")
    Carousle = apps.get_model("ecomapp", "Carousle")
    PaymentMethod = apps.get_model("ecomapp", "PaymentMethod")

    if Product.objects.exists():
        return

    if not PaymentMethod.objects.filter(kind="cod").exists():
        PaymentMethod.objects.create(
            name="Cash on Delivery",
            code="cod",
            kind="cod",
            description="Pay in cash when your order arrives.",
            sort_order=0,
            is_active=True,
        )

    cats = {}
    for i, (name, nav, image, desc) in enumerate(CATEGORIES):
        cat, _ = Category.objects.get_or_create(
            name=name,
            defaults={
                "navbar_title": nav,
                "slug": slugify(name),
                "image": image,
                "description": desc,
                "order": i,
                "is_active": True,
            },
        )
        cats[name] = cat

    subs = {}
    for cat_name, name, image in SUBCATEGORIES:
        subs[name], _ = SubCategory.objects.get_or_create(
            category=cats[cat_name], name=name, defaults={"image": image}
        )

    for i, row in enumerate(PRODUCTS):
        (name, sub, image, gallery, price, discount, sizes, colors, stock,
         new, featured, flash, fabric, description) = row
        product = Product.objects.create(
            name=name,
            slug=slugify(name),
            sku=f"MNR-{1001 + i}",
            category=subs[sub],
            image=image,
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
            order=i,
            is_available=True,
        )
        for j, extra in enumerate(gallery):
            ProductImage.objects.create(product=product, image=extra, order=j)

    if not Carousle.objects.exists():
        for i, (title, subtitle, image, button, link) in enumerate(BANNERS):
            Carousle.objects.create(
                title=title, subtitle=subtitle, image=image,
                button_text=button, link=link, order=i, is_active=True,
            )


class Migration(migrations.Migration):
    dependencies = [("ecomapp", "0009_payment_logo")]

    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
