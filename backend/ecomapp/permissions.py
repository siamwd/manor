from rest_framework.permissions import SAFE_METHODS, BasePermission

from accounts.roles import has_access

METHOD_ACTIONS = {"POST": "add", "PUT": "change", "PATCH": "change", "DELETE": "delete"}


def requires(permission):
    """Staff whose role includes this exact permission, e.g. "products.change"."""

    class Requires(BasePermission):
        def has_permission(self, request, view):
            return has_access(request.user, permission)

    return Requires


def area(name, public_read=False):
    """Map the HTTP method to view/add/change/delete of a dashboard area."""

    class Area(BasePermission):
        def has_permission(self, request, view):
            if request.method in SAFE_METHODS:
                return public_read or has_access(request.user, f"{name}.view")
            return has_access(request.user, f"{name}.{METHOD_ACTIONS[request.method]}")

    return Area


class IsOwner(BasePermission):
    message = "Only the store owner can manage roles and staff access."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_staff and user.is_superuser)
