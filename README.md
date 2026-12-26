# Catalogue mode

Site vitrine : les visiteurs parcourent les vêtements, sneakers et accessoires sans compte et sans achat possible. Seul le propriétaire se connecte, sur `/admin`.

## Lancer

Node.js 22.13 ou plus récent, aucune dépendance à installer.

    npm start

Le mot de passe admin s'affiche une seule fois, au premier démarrage. Pour le choisir : `ADMIN_PASSWORD='12 caractères minimum' npm start`.
Il se change ensuite dans Admin > Réglages. En cas d'oubli : `RESET_PASSWORD=1 npm start`, une seule fois.

## Mettre en ligne

Il faut un hébergeur qui exécute Node.js (ou le `Dockerfile`) avec un **disque persistant** : la base et les photos sont dans `DATA_DIR`. GitHub Pages ne convient pas.

| Variable | Rôle |
| --- | --- |
| `PORT` | Port d'écoute (3000 par défaut) |
| `DATA_DIR` | Dossier des données (`./data` par défaut), à sauvegarder |
| `TRUST_PROXY=1` | À activer derrière le proxy HTTPS de l'hébergeur, et seulement dans ce cas |

## Tests

    npm test

Police : Bricolage Grotesque, licence SIL OFL (`public/font-LICENSE.txt`).
