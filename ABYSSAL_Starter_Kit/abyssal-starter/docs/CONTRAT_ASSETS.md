# Contrat des ressources

Le jeu charge `./assets/manta.glb` et `./assets/porte.glb` depuis dist/webgl-view.js. Conserver ces chemins et les matériaux exportés. Chaque modèle doit conserver plus de 20 meshes pour les tests de référence.

Dans Blender, les collections MANTA et Porte permettent d'exporter les modèles séparément. La porte est masquée au démarrage dans la vue d'édition. La proue pointe vers +Y dans Blender et vers -Z après export glTF ; Y devient vertical dans Three.js.

Le fichier Abyssal.blend conserve les deux modèles. Le décor, les lumières et la caméra de l'affiche sont reconstruits par build.py avec l'option --poster ; ils ne sont pas enregistrés comme scène d'affiche dans ce .blend.

Aucune texture externe ni fichier sonore n'est nécessaire. Le son est synthétisé avec Web Audio. Les glyphes, halos et particules sont construits dans le code de rendu. Conserver la licence MIT de Three.js.
