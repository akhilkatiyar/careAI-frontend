"""ASGI config for glowmate_api project."""

import os
from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "glowmate_api.settings")
application = get_asgi_application()
