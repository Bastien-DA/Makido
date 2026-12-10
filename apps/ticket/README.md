# MS Ticket

Génère les tickets de caisse et reçus de paiement (contrat `ticket.proto`).

- `CreateTicket` : génère le PDF à partir de la commande reçue, le stocke dans S3 et enregistre son id et sa clé S3 en base (MongoDB). Un seul ticket par commande : rappelé pour la même commande, il renvoie le ticket existant sans régénérer le PDF.
- `GetTicket` : renvoie le ticket et le contenu du PDF.
- `CreatePaymentReceipt` : génère un PDF thermique 80 mm, le stocke dans S3 sous une clé déterministe et renvoie une URL signée à durée limitée.
- `GET /receipts/:paymentId?token=...` : sert le PDF si le token est valide.

Le reçu de paiement contient la référence de commande, l'identifiant du paiement,
le montant, la devise et la date de confirmation. Il s'agit d'un reçu Makido, pas
du reçu officiel Stripe. Payment transmet le lien signé à Gateway en gRPC après
la confirmation.

Configurez `TICKET_PUBLIC_BASE_URL` avec l'URL HTTPS publique du service et
`TICKET_RECEIPT_TOKEN_SECRET` avec un secret aléatoire d'au moins 32 octets.
La durée du lien est contrôlée par `TICKET_RECEIPT_LINK_TTL_SECONDS`.
Les variables d'environnement sont lues depuis le `.env` à la racine du
monorepo (voir `.env.example`). L'accès S3 passe par les variables standard du
SDK AWS (`AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`,
`AWS_SECRET_ACCESS_KEY`).

En local, `pnpm infra` à la racine lance MongoDB (`ticket-db`) et un serveur S3
RustFS (`ticket-s3`, bucket créé au démarrage, console sur
http://localhost:9001), puis `pnpm --filter @makido/ticket dev` lance le service.
