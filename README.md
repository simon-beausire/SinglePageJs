# Snake SPA

## Description

Ce projet est une application Single Page (SPA) de type jeu d'arcade Snake.
L'interface réagit aux actions utilisateur sans recharger la page.

## Fonctionnalités

- Menu de démarrage avec choix de la taille de grille (de 4x4 a 20x20).
- Selection du mode de jeu (classique ou multi-pommes).
- Affichage du score en direct.
- Affichage du meilleur score.
- Popup de victoire quand la grille est entierement remplie.
- Ecran de fin de partie avec relance rapide.
- Design responsive avec palette visuelle inspirée du Snake classique.

## Critères techniques implémentés

- Manipulation dynamique du DOM:
  - Generation de la grille via `document.createElement`.
  - Insertion des cellules via `appendChild`.
  - Injection dynamique de contenu avec template literal.
- Gestion des evenements:
  - `keydown` pour deplacer le serpent.
  - `submit` pour lancer la partie depuis le menu.
  - `change` pour choisir taille de grille et mode.
  - `click` pour rejouer et revenir au menu.
- Persistance LocalStorage:
  - Sauvegarde du meilleur score.
  - Sauvegarde de la taille de grille choisie.
  - Sauvegarde du nom joueur et du mode.
  - Restauration automatique au rafraichissement.
- Logique de programmation:
  - Utilisation de tableaux et objets pour la grille, le serpent et la pomme.
  - Utilisation de `forEach` pour marquer le serpent dans la grille.

## Fichiers

- `index.html`
- `style.css`
- `script.js`
- `README.md`

## Lancer le projet

### Option 1 (simple)

Ouvrir `index.html` dans le navigateur.

### Option 2 (avec API score CSV)

Le projet contient aussi un serveur Node dans `server.js` pour stocker les scores dans `scores.csv`.

1. Installer Node.js.
2. Dans le dossier du projet, lancer:
   - `node server.js`
3. Ouvrir: http://127.0.0.1:3000

Quand le serveur n'est pas lance, la persistance reste fonctionnelle via LocalStorage.
