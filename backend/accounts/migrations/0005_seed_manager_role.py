from django.db import migrations

# Full access as of this migration; existing staff keep what they could do before.
AREAS = {
    "overview": ["view"],
    "orders": ["view", "change"],
    "products": ["view", "add", "change", "delete"],
    "categories": ["view", "add", "change", "delete"],
    "customers": ["view", "change"],
    "homepage": ["view", "add", "change", "delete"],
    "banners": ["view", "add", "change", "delete"],
    "coupons": ["view", "add", "change", "delete"],
    "reviews": ["view", "change", "delete"],
    "messages": ["view", "change", "delete"],
    "settings": ["view", "add", "change", "delete"],
}


def seed(apps, schema_editor):
    Role = apps.get_model("accounts", "Role")
    Profile = apps.get_model("accounts", "Profile")
    User = apps.get_model("auth", "User")
    permissions = [f"{area}.{action}" for area, actions in AREAS.items() for action in actions]
    manager, _ = Role.objects.get_or_create(name="Manager", defaults={"permissions": permissions})
    for user in User.objects.filter(is_staff=True, is_superuser=False):
        Profile.objects.update_or_create(user=user, defaults={"role": manager})


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0004_roles"),
    ]

    operations = [
        migrations.RunPython(seed, migrations.RunPython.noop),
    ]
