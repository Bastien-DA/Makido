# MS Paiement

Adapter vers un prestataire de paiement externe (Stripe aujourd'hui).

- Crée les paiements à la demande des autres services (gRPC, contrat `payment.proto`).
- Reçoit le callback du prestataire, vérifie sa signature et met à jour le statut en base (MongoDB).
- Notifie le MS Commande par webhook HTTP quand un paiement réussit ou échoue.

Le webhook contient `eventId`, `type` (`PaymentSucceeded` ou `PaymentFailed`),
`paymentId`, `orderId` (la référence de commande) et `occurredAt`. L'identifiant
est déterministe pour un paiement finalisé (`payment:<paymentId>:<type>`), afin
qu'une nouvelle livraison du même callback Stripe soit dédupliquée côté Commande.
Si le webhook Commande échoue, l'erreur remonte au callback Stripe ; une livraison
répétée renvoie le même événement.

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
