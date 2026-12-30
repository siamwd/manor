"""What dashboard staff may do. Owners (superusers) may do everything."""

VIEW, ADD, CHANGE, DELETE = "view", "add", "change", "delete"

# (area, label, actions available in that area)
AREAS = [
    ("overview", "Overview (sales & revenue)", [VIEW]),
    ("orders", "Orders", [VIEW, CHANGE]),
    ("products", "Products", [VIEW, ADD, CHANGE, DELETE]),
    ("categories", "Categories", [VIEW, ADD, CHANGE, DELETE]),
    ("customers", "Customers", [VIEW, CHANGE]),
    ("homepage", "Home page & delivery charges", [VIEW, ADD, CHANGE, DELETE]),
    ("banners", "Hero slides", [VIEW, ADD, CHANGE, DELETE]),
    ("coupons", "Coupons", [VIEW, ADD, CHANGE, DELETE]),
    ("reviews", "Reviews", [VIEW, CHANGE, DELETE]),
    ("messages", "Messages", [VIEW, CHANGE, DELETE]),
    ("settings", "Settings (payments & subscribers)", [VIEW, ADD, CHANGE, DELETE]),
]
ALL_PERMISSIONS = [f"{area}.{action}" for area, _, actions in AREAS for action in actions]


def user_permissions(user):
    """Permission codes of a user, e.g. ["products.view", "products.add"]."""
    if not (user and user.is_authenticated and user.is_active and user.is_staff):
        return []
    if user.is_superuser:
        return list(ALL_PERMISSIONS)
    role = getattr(getattr(user, "profile", None), "role", None)
    return [p for p in ALL_PERMISSIONS if p in role.permissions] if role else []


def has_access(user, permission):
    if user and user.is_authenticated and user.is_active and user.is_staff and user.is_superuser:
        return True
    return permission in user_permissions(user)
