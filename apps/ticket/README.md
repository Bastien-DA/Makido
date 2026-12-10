# MS Ticket

Génère les tickets de caisse, uniquement en gRPC (contrat `ticket.proto`).

- `CreateTicket` : génère le PDF à partir de la commande reçue, le stocke dans S3 et enregistre son id et sa clé S3 en base (MongoDB). Un seul ticket par commande : rappelé pour la même commande, il renvoie le ticket existant sans régénérer le PDF.
- `GetTicket` : renvoie le ticket et le contenu du PDF.

La commande reçue est générique en attendant le contrat du MS Commande.

Les variables d'environnement sont lues depuis le `.env` à la racine du monorepo (voir `.env.example`). L'accès S3 passe par les variables standard du SDK AWS (`AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`).

En local, `pnpm infra` à la racine lance MongoDB (`ticket-db`) et un serveur S3 RustFS (`ticket-s3`, bucket créé au démarrage, console sur http://localhost:9001), puis `pnpm --filter @makido/ticket dev` lance le service.
