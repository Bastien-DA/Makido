# MS Ticket

Génère les tickets de caisse et reçus de paiement (contrat `ticket.proto`).

- `CreateTicket` : met en file la génération du PDF de commande et renvoie immédiatement un accusé de réception.
- `GetTicket` : renvoie les métadonnées du ticket créé.
- `CreatePaymentReceipt` : met en file la génération d'un PDF thermique 80 mm et renvoie immédiatement un accusé de réception.
- `GET /receipts/:paymentId?token=...` : sert le PDF si le token est valide.
- `GET /tickets/:commandId?token=...` : sert le ticket de commande si le token est valide.

Les deux méthodes de création répondent immédiatement avec `accepted` et un
`jobId`. La génération est réalisée par le worker BullMQ `ticket-documents`,
déployable séparément via `pnpm --filter @makido/ticket start:worker`. Après
stockage du PDF, le worker envoie le lien signé en gRPC : à Command pour un
ticket de commande, à Payment pour un reçu de paiement. Un seul ticket par
commande est conservé dans MongoDB. Redis conserve la file
entre les redémarrages de l'API et du worker ; les traitements sont idempotents,
avec cinq tentatives et backoff exponentiel.

Le reçu de paiement contient la référence de commande, l'identifiant du paiement,
le montant, la devise et la date de confirmation. Il s'agit d'un reçu Makido, pas
du reçu officiel Stripe. Payment transmet le lien signé à Gateway en gRPC après
la confirmation.

Le worker utilise `COMMAND_GRPC_URL` et `PAYMENT_GRPC_URL` pour les callbacks.
Il doit aussi avoir accès à `COMMAND_GRPC_SERVER_CA_PATH`,
`TICKET_GRPC_CLIENT_KEY_PATH` et `TICKET_GRPC_CLIENT_CERT_PATH` pour son callback
mTLS vers Command. Command accepte le CA du certificat via
`TICKET_CLIENT_CA_PATH` (ou le CA client gRPC déjà configuré).

Configurez `TICKET_PUBLIC_BASE_URL` avec l'URL HTTPS publique du service et
`TICKET_RECEIPT_TOKEN_SECRET` avec un secret aléatoire d'au moins 32 octets.
La durée du lien est contrôlée par `TICKET_RECEIPT_LINK_TTL_SECONDS`.
Les variables d'environnement sont lues depuis le `.env` à la racine du
monorepo (voir `.env.example`). L'accès S3 passe par les variables standard du
SDK AWS (`AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`,
`AWS_SECRET_ACCESS_KEY`).

En local, `pnpm infra` à la racine lance Redis (`ticket-redis`), MongoDB
(`ticket-db`) et un serveur S3 RustFS (`ticket-s3`, bucket créé au démarrage,
console sur http://localhost:9001). Lancez ensuite l'API avec
`pnpm --filter @makido/ticket dev` et le worker avec
`pnpm --filter @makido/ticket dev:worker`.
