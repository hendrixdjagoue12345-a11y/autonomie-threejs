"""Convertit le rendu Blender en image d’accueil WebP."""

from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "dist" / "assets"
with Image.open(ASSETS / "hero.png") as source:
    image = source.convert("RGB")
    image = image.filter(ImageFilter.MedianFilter(3))
    image.save(ASSETS / "hero.webp", quality=91, method=6)
print("Image créée : dist/assets/hero.webp")
