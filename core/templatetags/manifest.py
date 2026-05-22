import json
from pathlib import Path

from django import template
from django.templatetags.static import static

register = template.Library()

MANIFEST_PATH = Path(__file__).resolve().parent.parent.parent / 'static' / 'dist' / '.vite' / 'manifest.json'


def _build_lookup():
    if not MANIFEST_PATH.exists():
        return {}
    try:
        data = json.loads(MANIFEST_PATH.read_text())
    except (json.JSONDecodeError, OSError):
        return {}

    lookup = {}
    for key, entry in data.items():
        file_name = entry['file']
        name = entry.get('name') or Path(entry.get('src', key)).stem
        lookup[f'dist/{name}.js'] = file_name
    return lookup


@register.simple_tag
def manifest(asset_path):
    lookup = _build_lookup()
    hashed = lookup.get(asset_path)
    if hashed:
        return static('dist/' + hashed)
    return static(asset_path)
