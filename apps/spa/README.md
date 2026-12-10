# SPA Makido

Borne de commande (`/borne`) et interface cuisine (`/cuisine`).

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
│   ├── kitchen    # préparation et remise des commandes
│   └── welcome    # accueil de la borne
├── layouts     # cadres de la borne, de la cuisine et de l'accueil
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

| Route                                 | Corps ou paramètres                      | Réponse                                                        |
| :------------------------------------ | :--------------------------------------- | :------------------------------------------------------------- |
| `GET /articles`                       | `category`, `onlyAvailable`              | `ArticleListResponse`                                          |
| `GET /articles/:id`                   |                                          | `ArticleResponse`                                              |
| `POST /orders`                        | `FinalizeCommandRequest` + `serviceMode` | `FinalizeCommandResponse`                                      |
| `POST /payments`                      | `CreatePaymentRequest` + `method`        | `CreatePaymentResponse`                                        |
| `GET /orders/:reference/events` (SSE) |                                          | événements `payment` (`{ "status": "SUCCEEDED" }`) et `ticket` |

- `serviceMode` (`EAT_IN`, `TAKE_AWAY`) et `method` (`CARD`, `APPLE_PAY`, `GOOGLE_PAY`, `CASH`) n'existent pas encore dans les fichiers `.proto`.
- Le flux SSE doit envoyer l'état courant dès la connexion : le paiement est souvent confirmé pendant que le client est encore sur la page Stripe.

## Cuisine

| Adresse                 | Vue                                                |
| :---------------------- | :------------------------------------------------- |
| `/cuisine`              | tout                                               |
| `/cuisine?vue=cuisine`  | commandes à préparer, bouton « Prête à récupérer » |
| `/cuisine?vue=comptoir` | commandes prêtes, bouton « Commande récupérée »    |

Ajouter `stats=non` à l'adresse masque les compteurs, comme le bouton « Masquer les stats ».

La barre de sushis se remplit avec les commandes préparées d'affilée en moins de `STREAK_MAX_SECONDS` secondes (300). Elle est pleine à `STREAK_GOAL` commandes (10), et une commande trop lente la vide. Les deux valeurs sont dans `features/kitchen/domain/kitchen-stats.ts`.

Routes attendues, à créer dans la Gateway :

| Route                                | Réponse                                                                                                             |
| :----------------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| `GET /command/kitchen`               | `{ "commands": [Command] }`, toutes les commandes payées du jour, y compris récupérées (compteurs)                  |
| `POST /command/:reference/ready`     | la `Command` modifiée                                                                                               |
| `POST /command/:reference/collected` | la `Command` modifiée                                                                                               |
| `GET /command/kitchen/events` (SSE)  | un événement `command` contenant la `Command` complète, à chaque nouvelle commande et à chaque changement de statut |

Le type `Command` est `KitchenCommand`, dans `features/kitchen/domain/kitchen-command.ts`. Son statut passe de `PREPARING` à `READY`, puis à `COLLECTED`.

Si le flux SSE est coupé, un bandeau s'affiche, la SPA se reconnecte, puis relit la liste : la Gateway n'a pas à renvoyer les événements manqués.

Avec les données simulées, une commande arrive toutes les 20 secondes. Elles restent en mémoire : elles ne sont pas partagées entre deux onglets et ne viennent pas de la borne.

## Images

Déposer les fichiers dans `public/images` ; un placeholder s'affiche tant qu'ils manquent.

| Dossier      | Fichiers (`.png`)                                                                          |
| :----------- | :----------------------------------------------------------------------------------------- |
| `home`       | `hero-burger` (détouré)                                                                    |
| `categories` | `burgers`, `accompagnements`, `boissons`, `desserts`, `menus`, `sauces`                    |
| `burgers`    | `sakura-burger`, `tokyo-burger`, `zen-burger`, `umi-burger` (détourés)                     |
| `menus`      | `menu-sakura`, `menu-tokyo`                                                                |
| `sides`      | `frites-maison`, `riz-japonais`, `salade-wakame`, `gyozas`                                 |
| `drinks`     | `the-vert`, `bubble-tea`, `soda-japonais`, `eau-plate`                                     |
| `desserts`   | `mochi-sakura`, `mochi-chocolat`                                                           |
| `sauces`     | `sauce-teriyaki`, `sauce-wasabi`                                                           |
| `sushi`      | barre de la cuisine (détourés), liste dans `features/kitchen/presentation/sushi-images.ts` |

Le logo et les motifs viennent du dossier `assets` à la racine du dépôt.
