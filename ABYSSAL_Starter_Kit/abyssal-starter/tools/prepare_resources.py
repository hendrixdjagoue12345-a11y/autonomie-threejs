"""Ressources Three.js du kit. Réinstallation réseau uniquement avec --refresh."""
from pathlib import Path
from urllib.request import urlopen
import sys
ROOT = Path(__file__).resolve().parents[1]
VERSION = "0.160.1"
BASE = f"https://cdn.jsdelivr.net/npm/three@{VERSION}/"
VENDOR = ROOT / "dist" / "vendor"
FILES = {
    "three.module.js": "build/three.module.js",
    "GLTFLoader.js": "examples/jsm/loaders/GLTFLoader.js",
    "BufferGeometryUtils.js": "examples/jsm/utils/BufferGeometryUtils.js",
    "LICENSE": "LICENSE",
}
if "--refresh" not in sys.argv:
    missing = [name for name in FILES if not (VENDOR / name).is_file()]
    if missing:
        raise SystemExit("Fichiers absents : " + ", ".join(missing) + ". Restaurer le kit ou ajouter --refresh.")
    print("Three.js est déjà fourni. Aucun téléchargement nécessaire.")
else:
    VENDOR.mkdir(parents=True, exist_ok=True)
    for name, remote_path in FILES.items():
        with urlopen(BASE + remote_path, timeout=45) as response:
            content = response.read().decode("utf-8")
        content = content.replace("from 'three'", "from './three.module.js'")
        content = content.replace("'../utils/BufferGeometryUtils.js'", "'./BufferGeometryUtils.js'")
        (VENDOR / name).write_text(content, encoding="utf-8")
        print("Réinstallé : " + name)
