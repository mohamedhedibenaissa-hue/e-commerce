# Twotwo

Boutique de vêtements, sneakers et accessoires, en français et en anglais. Site statique (Vite) sur Cloudflare Pages ; base de données, connexion, photos et Edge Functions sur Supabase.

## Essayer sur son ordinateur

    npm install
    npm run dev

Sans configuration, le site démarre en démonstration : articles inventés, aucune vraie commande. L'admin (`/admin`) accepte alors n'importe quel identifiant.

## Mettre en ligne

À faire une fois. Ensuite, chaque modification de la branche `main` est testée puis publiée automatiquement.

`sans_base` est vide, pour chaque site, dans `.github/workflows/deploy.yml` : la publication est complète, avec Supabase et l'admin. En secours, la valeur `oui` publie le site seul, avec les articles de `src/articles.js`, sans admin ni commandes.

### Les deux sites
Le même code publie deux sites indépendants, décrits dans `deploy.yml`. Articles, réglages, commandes et admin sont séparés ; une modification du code s'applique aux deux.

| Site | Projet Cloudflare Pages | Projet Supabase |
| --- | --- | --- |
| Premier | `twotwo` | `foytpgxbpdtlfjitgwsx` |
| Deuxième | `twotwo-2` | `dqgpfgvjciqimdbtghoy` |

Les variables `SUPABASE_PROJECT_REF`, `SUPABASE_KEY` et `SITE_URL` ne concernent que le premier. L'accès admin (étape 4) est à créer dans chaque projet Supabase.

### 1. Supabase
1. Crée un projet, région **Europe (Paris ou Francfort)**.
2. Note l'identifiant du projet (Project Settings > General) et la clé **publishable** (Project Settings > API Keys).
3. Crée un jeton dans Account > Access Tokens.

### 2. Cloudflare
1. Note l'**Account ID** (page Workers & Pages).
2. Crée un jeton dans My Profile > API Tokens, avec le seul droit **Account / Cloudflare Pages / Edit**.

### 3. GitHub
Dans le dépôt : Settings > Secrets and variables > Actions.

| Onglet | Nom | Valeur | |
| --- | --- | --- | --- |
| Secrets | `SUPABASE_ACCESS_TOKEN` | jeton Supabase | requis |
| Secrets | `CLOUDFLARE_API_TOKEN` | jeton Cloudflare | requis |
| Variables | `SUPABASE_PROJECT_REF` | identifiant du projet | déjà dans `deploy.yml`, à remplir pour changer de compte |
| Variables | `SUPABASE_KEY` | clé publishable (publique) | déjà dans `deploy.yml`, à remplir pour changer de compte |
| Variables | `CLOUDFLARE_ACCOUNT_ID` | Account ID | déjà dans `deploy.yml`, à remplir pour changer de compte |
| Variables | `SITE_URL` | adresse du site, pour les liens des e-mails | déjà dans `deploy.yml`, à remplir avec un autre domaine |
| Secrets | `RESEND_API_KEY` | clé [Resend](https://resend.com) | pour les e-mails |
| Variables | `EMAIL_FROM` | `Twotwo <commandes@ton-domaine.fr>` | pour les e-mails |
| Secrets | `TURNSTILE_SECRET_KEY` | Cloudflare > Turnstile | anti-robot |
| Variables | `TURNSTILE_SITE_KEY` | Cloudflare > Turnstile | anti-robot |

Ne mets jamais la clé **secret** ou **service_role** de Supabase dans une variable.
Les deux clés Turnstile vont ensemble : avec une seule, les commandes sont refusées ou non protégées.
Resend n'envoie d'e-mails aux clients qu'avec un nom de domaine vérifié.

### 4. Créer ton accès admin
1. Supabase > Authentication > Users > **Add user**, avec un mot de passe long et unique.
2. Supabase > SQL Editor, en remplaçant l'adresse :

       insert into public.admins select id from auth.users where email = 'ton-adresse@exemple.fr';

Les inscriptions publiques sont fermées automatiquement à chaque publication.

### 5. Ouvrir la boutique
Sans SIRET, `/admin` > Réglages n'affiche que la livraison et WhatsApp. Ouvre `/admin/reglages?vente=1` pour voir tous les champs. Remplis les informations, puis coche « Boutique ouverte aux commandes ». Tant que ce n'est pas fait, aucune commande ne peut passer. Si un numéro WhatsApp est rempli, le client peut quand même y envoyer son panier : rien n'est enregistré ni réservé.

## Règles de vente
- **Livraison rapide** : stock suivi par taille, réservé à la commande, rendu si elle est annulée.
- **Sur commande** : pas de limite de stock, délai propre à chaque produit.
- Statuts : Nouvelle, Payée, Préparée, Expédiée, Livrée. On avance ou on recule d'une étape. L'annulation est possible avant l'expédition.
- Après la commande, WhatsApp s'ouvre avec le numéro de commande, si un numéro WhatsApp est rempli dans `/admin` > Réglages.
- Les articles ne sont ni repris ni échangés, hors rétractation légale de 14 jours et garanties légales.
- Prix, frais et stock sont recalculés par la base : le navigateur ne décide de rien.

## Suivi de colis
`/suivi` affiche le suivi de 17TRACK (gratuit, sans clé) dans un cadre, pour les transporteurs du monde entier. Si le cadre reste vide, un lien ouvre le même suivi sur leur site.

## Tests

    npm test

Ils appliquent les vraies migrations sur un Postgres embarqué et vérifient droits d'accès, stock, statuts et Edge Functions. Pour modifier la base, ajoute un nouveau fichier dans `supabase/migrations` sans toucher aux anciens.

Police : Mona Sans, licence SIL OFL (`public/font-LICENSE.txt`).
