# ABYSSAL - Starter kit

Extraire ce dossier, puis l'ouvrir dans votre IDE. Toutes les commandes sont à exécuter à sa racine, à côté de package.json et server.mjs.

## Démarrer

Node.js 22 ou supérieur suffit au parcours web et aux tests.

```sh
npm start
```

Ouvrir http://localhost:8000. Le serveur ne compile rien. Aucun npm install ni téléchargement de dépendances n'est nécessaire. L'accueil et l'affiche apparaissent ; le bouton principal ouvre un dialogue de test. La mission n'est pas encore programmée.

## Contrôler les ressources

```sh
npm run check:assets
npm run check
```

Les GLB, le WebP et Three.js sont déjà prêts. Le contrôle de ressources lit réellement les modèles et vérifie les fichiers fournis. Le contrôle de syntaxe ne garantit pas que le jeu est terminé.

## Suivre le guide adapté

Le guide est inclus dans [docs/ABYSSAL_Guide_Starter_Kit.pdf](docs/ABYSSAL_Guide_Starter_Kit.pdf).

| Chapitres | Travail |
| --- | --- |
| 1 à 3 | Vérifier le kit et lire l'interface déjà fournie |
| 4 et 5 | Explorer Blender et le visuel ; régénération facultative |
| 6 | Remplacer dist/mission.js pour programmer la simulation |
| 7 | Remplacer dist/optics.js pour la projection |
| 8 | Remplacer dist/canvas-view.js et tester le contrôleur provisoire |
| 9 | Remplacer dist/audio.js |
| 10 | Remplacer dist/webgl-view.js |
| 11 | Remplacer entièrement dist/app.js par le contrôleur final |
| 12 à 14 | Tests, recette, livraison et références |

Les fichiers de jeu sont des emplacements à remplacer, avec des exports d'attente. Ils ne contiennent pas la solution. Le PDF fournit les blocs à intégrer et distingue les références déjà présentes des fichiers à programmer.

`npm test` est à exécuter au chapitre 12. Avant la réalisation du chapitre 6, les tests de mission échouent volontairement sur le message "Chapitre 6 à réaliser". Le test des modèles reste indépendant du moteur.

## Ressources Blender

- blender/Abyssal.blend : MANTA et porte, avec matériaux.
- dist/assets/manta.glb et porte.glb : exports utilisés par Three.js.
- dist/assets/hero.webp : affiche d'accueil.
- blender/build.py : reproduction des modèles et de l'affiche.

Blender 4.3.x et Python sont facultatifs si l'on conserve les ressources fournies. Pour régénérer, suivre les chapitres 4 et 5 du guide, dans une copie du dossier. Les scripts écrasent leurs exports. Three.js et sa licence MIT sont dans dist/vendor. Aucun jQuery.

## Git et publication

Le kit n'inclut pas de dépôt .git. Initialiser votre propre dépôt si souhaité. Le dossier dist est ici le dossier des sources web, pas une compilation : il doit être suivi dans Git. Le site terminé se publie à partir de dist.

Propriété de Julien Grade
