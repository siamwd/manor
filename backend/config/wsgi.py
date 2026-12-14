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
