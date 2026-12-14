"""
WSGI config for config project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/6.0/howto/deployment/wsgi/
"""

import logging
import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

application = get_wsgi_application()

# On Vercel there is no shell to run "manage.py migrate", so apply any pending
# migrations when a new instance starts. Set AUTO_MIGRATE=0 to turn this off.
if os.getenv("VERCEL") and os.getenv("AUTO_MIGRATE", "1") == "1":
    try:
        from django.core.management import call_command

        call_command("migrate", interactive=False, verbosity=0)
    except Exception:  # keep serving even if the database is unreachable
        logging.getLogger(__name__).exception("Automatic migrate failed")

# Create (or update) an admin account from environment variables, so the
# deployed dashboard can be used without a shell. The password lives only in
# the Vercel settings, never in the code.
_admin_user = os.getenv("DJANGO_SUPERUSER_USERNAME", "").strip()
_admin_pass = os.getenv("DJANGO_SUPERUSER_PASSWORD", "")
if os.getenv("VERCEL") and _admin_user and _admin_pass:
    try:
        from django.contrib.auth.models import User

        admin, _ = User.objects.get_or_create(
            username=_admin_user,
            defaults={"email": os.getenv("DJANGO_SUPERUSER_EMAIL", "")},
        )
        if not (admin.is_staff and admin.is_superuser and admin.is_active
                and admin.check_password(_admin_pass)):
            admin.is_staff = admin.is_superuser = admin.is_active = True
            admin.set_password(_admin_pass)
            admin.save()
    except Exception:
        logging.getLogger(__name__).exception("Admin account setup failed")
