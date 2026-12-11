# Catalogue de burgers sushi

Le MS Commande expose le catalogue avec le RPC gRPC `CommandService.GetArticles`. La requête accepte `onlyAvailable` et `category`, combinables : si `onlyAvailable` est omis, seuls les articles disponibles sont renvoyés ; si `category` est omis, toutes les catégories sont incluses. Utiliser `onlyAvailable: false` pour inclure les articles indisponibles.

Les anciennes méthodes `FindArticlesKiosk` et `FindArticlesByCategory` sont supprimées : les clients doivent utiliser `GetArticles` avec les filtres correspondants. Chaque article peut inclure des groupes de personnalisations avec un minimum, un maximum, une quantité déjà comprise dans le prix et les options proposées.

Le prix de l'article inclut les sélections indiquées par `includedSelections`. Chaque unité sélectionnée au-delà de cette quantité ajoute le `additionalPrice` de l'option. Les groupes de sauces et de suppléments ont zéro sélection incluse : toute option choisie est donc facturée.

## Burgers proposés

| Burger        | Prix de base | Personnalisations principales                                                                                                                   |
| ------------- | -----------: | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Tokyo Saumon  |      11,90 € | De 1 à 3 morceaux de saumon, dont 1 inclus ; sauces ponzu-yuzu, mayonnaise sésame ou épicée ; avocat, cream cheese ou oignons croustillants.    |
| Thon Épicé    |      10,90 € | De 1 à 3 morceaux de thon, dont 1 inclus ; sauces mayonnaise épicée, teriyaki ou ponzu-yuzu ; avocat, œufs de poisson ou oignons croustillants. |
| Ebi Tempura   |      10,50 € | De 1 à 3 crevettes tempura, dont 1 incluse ; sauces mayonnaise yuzu, teriyaki ou épicée ; avocat, cream cheese ou edamame.                      |
| Umami Végétal |       9,90 € | Sauces mayonnaise yuzu, teriyaki ou ponzu-yuzu ; avocat, shiitakés, cream cheese ou edamame.                                                    |

Les groupes de sauces autorisent jusqu'à deux sélections et les groupes de suppléments jusqu'à trois. Les tarifs et options détaillés sont définis avec les articles dans [01-articles.sql](../apps/article/fixtures/01-articles.sql).

Les anciens burgers proposent une portion supplémentaire de garniture et des sauces ; les menus permettent de choisir un accompagnement et une boisson. Les accompagnements, boissons, desserts et la sauce possèdent également des options adaptées. Ces données sont des exemples : les allergènes de chaque option doivent être vérifiés avant une utilisation réelle.

## Chargement des données de démonstration

Les fichiers `fixtures/*.sql` des MS Article et Commande ne font que des insertions : le schéma est créé par les migrations TypeORM au démarrage du service. Une fois le service démarré au moins une fois, compiler puis charger les fixtures depuis la racine :

```bash
pnpm --filter @makido/articles build && pnpm --filter @makido/articles fixtures
pnpm --filter @makido/command build && pnpm --filter @makido/command fixtures
```

La connexion utilise le `.env` du service (`ARTICLE_DATABASE_URL` pour Article, `DB_*` pour Commande). Chaque fichier est exécuté dans une transaction, et les lignes déjà présentes sont conservées (`ON CONFLICT DO NOTHING`) : la commande peut être relancée. Ne l'exécutez pas sur une base de production.
