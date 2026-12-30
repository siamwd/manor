from django.contrib.auth.models import User
from django.db import models


class Role(models.Model):
    """A named set of dashboard permissions (see accounts/roles.py)."""

    name = models.CharField(max_length=60, unique=True)
    permissions = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    phone = models.CharField(max_length=15, unique=True, null=True, blank=True)
    # Dashboard role; only used while user.is_staff is set.
    role = models.ForeignKey(Role, on_delete=models.PROTECT, null=True, blank=True, related_name="profiles")

    def __str__(self):
        return self.user.username
