# MS Paiement

Adapter vers un prestataire de paiement externe (Stripe aujourd'hui).

- Crée les paiements à la demande des autres services (gRPC, contrat `payment.proto`).
- Reçoit le callback du prestataire, vérifie sa signature et met à jour le statut en base (MongoDB).
- Notifie le MS Commande en gRPC (`PaymentConfirmed`, contrat `command.proto`) quand un paiement réussit, et `PaymentFailed` quand il échoue ou expire : Commande rend alors le stock réservé.
- `CancelPayment` (appelé par la Gateway, `POST /payments/cancel`, quand le client revient de Stripe sans payer) ferme la session Stripe Checkout puis passe le paiement en `FAILED`. Sans effet si le client a déjà payé.

La requête contient `reference` (la référence de commande), `amount`, `paymentId`
et `createdAtUtc`. Commande vérifie le montant et ne rejoue aucune étape déjà
faite : une nouvelle livraison du même callback Stripe est donc sans effet. Si
Commande est injoignable, l'erreur remonte au callback Stripe, qui le rejoue ; un
refus métier (montant, commande inconnue) est journalisé sans rejeu.

Lorsqu'un paiement réussit, le service demande au service Ticket de générer un
reçu PDF thermique. Ticket répond immédiatement avec un accusé de mise en file,
puis appelle Payment en gRPC une fois le document stocké. Payment transmet alors
l'URL signée à Gateway par gRPC (notification uniquement, Gateway ne persiste
pas encore les reçus). Le lien expire après
`TICKET_RECEIPT_LINK_TTL_SECONDS`. Les callbacks Stripe répétés régénèrent le
même document et renvoient la notification, ce qui permet de reprendre après
une indisponibilité de Ticket ou Gateway.

La connexion Payment → Gateway utilise gRPC mTLS ; configurez
`GATEWAY_GRPC_URL`, `GATEWAY_GRPC_SERVER_CA_PATH`, `PAYMENT_GRPC_PRIVATE_KEY_PATH`
et `PAYMENT_GRPC_CERT_PATH`.

Les variables d'environnement sont lues depuis le `.env` à la racine du monorepo (voir `.env.example`).
