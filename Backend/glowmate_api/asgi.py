"""ASGI config for glowmate_api project."""

import os
from django.core.asgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "glowmate_api.settings")
application = get_wsgi_application()
