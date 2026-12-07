# SPA Makido

Borne de commande (`/borne`) et interface cuisine (`/cuisine`, à développer).

## Données simulées ou Gateway

Une seule variable, dans `.env.development` :

```bash
VITE_USE_MOCKS=true   # false : appels à la Gateway
```

Redémarrer Vite après l'avoir changée. Hors développement, la valeur par défaut est `false`.

## Organisation

```text
src
├── core        # configuration, client HTTP, stockage, dépendances (dependencies)
├── features
│   ├── catalog    # articles et personnalisations
│   ├── cart       # panier (CartContext) et mode de consommation
│   ├── checkout   # commande, paiement, suivi
│   └── welcome    # accueil de la borne
├── layouts     # cadre de la borne, cadre des autres pages
└── shared      # composants d'interface, hooks et routes communs
```

Dans une feature, les dépendances vont vers le domaine :

- `domain` : types, règles métier et interfaces des repositories, sans React ni HTTP ;
- `application` : cas d'usage qui coordonnent plusieurs repositories ;
- `infrastructure` : implémentations `http` et `mock` des repositories ;
- `presentation` : pages, composants, hooks et contextes React.

`core/dependencies/create-dependencies.ts` est le seul fichier qui choisit entre `http` et `mock`.

## Routes attendues de la Gateway

En développement, `/api` est relayé vers `http://localhost:3000` (préfixe retiré).

| Route | Corps ou paramètres | Réponse |
| :--- | :--- | :--- |
| `GET /articles` | `category`, `onlyAvailable` | `ArticleListResponse` |
| `GET /articles/:id` | | `ArticleResponse` |
| `POST /orders` | `FinalizeCommandRequest` + `serviceMode` | `FinalizeCommandResponse` |
| `POST /payments` | `CreatePaymentRequest` + `method` | `CreatePaymentResponse` |
| `GET /orders/:reference/events` (SSE) | | événements `payment` (`{ "status": "SUCCEEDED" }`) et `ticket` |

- `serviceMode` (`EAT_IN`, `TAKE_AWAY`) et `method` (`CARD`, `APPLE_PAY`, `GOOGLE_PAY`, `CASH`) n'existent pas encore dans les fichiers `.proto`.
- Le flux SSE doit envoyer l'état courant dès la connexion : le paiement est souvent confirmé pendant que le client est encore sur la page Stripe.

## Images

Déposer les fichiers dans `public/images` ; un placeholder s'affiche tant qu'ils manquent.

| Dossier | Fichiers (`.png`) |
| :--- | :--- |
| `home` | `hero-burger` (détouré) |
| `categories` | `burgers`, `accompagnements`, `boissons`, `desserts`, `menus`, `sauces` |
| `burgers` | `sakura-burger`, `tokyo-burger`, `zen-burger`, `umi-burger` (détourés) |
| `menus` | `menu-sakura`, `menu-tokyo` |
| `sides` | `frites-maison`, `riz-japonais`, `salade-wakame`, `gyozas` |
| `drinks` | `the-vert`, `bubble-tea`, `soda-japonais`, `eau-plate` |
| `desserts` | `mochi-sakura`, `mochi-chocolat` |
| `sauces` | `sauce-teriyaki`, `sauce-wasabi` |

Le logo et les motifs viennent du dossier `assets` à la racine du dépôt.
