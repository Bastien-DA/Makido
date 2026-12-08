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

Les variables d'environnement sont lues depuis le `.env` à la racine du monorepo (voir `.env.example`).
