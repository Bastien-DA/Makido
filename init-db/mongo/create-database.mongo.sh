#!/bin/bash
# Exécuté une seule fois par l'image mongo, au premier démarrage (volume vide).
# Crée une base et un utilisateur dédiés pour le service Ticket et pour le service Payment.
set -e

: "${TICKET_DB_NAME:?TICKET_DB_NAME manquant}"
: "${TICKET_DB_USER:?TICKET_DB_USER manquant}"
: "${TICKET_DB_PASSWORD:?TICKET_DB_PASSWORD manquant}"
: "${PAYMENT_DB_NAME:?PAYMENT_DB_NAME manquant}"
: "${PAYMENT_DB_USER:?PAYMENT_DB_USER manquant}"
: "${PAYMENT_DB_PASSWORD:?PAYMENT_DB_PASSWORD manquant}"

# Les valeurs sont lues via process.env dans mongosh : pas d'interpolation
# shell dans le JS, donc pas de souci avec les caractères spéciaux des mots de passe.
mongosh --quiet \
  --username "$MONGO_INITDB_ROOT_USERNAME" \
  --password "$MONGO_INITDB_ROOT_PASSWORD" \
  --authenticationDatabase admin <<'EOJS'

function createServiceDb(name, user, password) {
  const target = db.getSiblingDB(name);

  if (!target.getUser(user)) {
    target.createUser({
      user: user,
      pwd: password,
      roles: [{ role: 'readWrite', db: name }],
    });
  }

  // Mongo ne crée la base qu'à la première écriture : on la matérialise.
  if (!target.getCollectionNames().includes('_init')) {
    target.createCollection('_init');
  }

  print(`Base "${name}" prête pour l'utilisateur "${user}"`);
}

createServiceDb(process.env.TICKET_DB_NAME, process.env.TICKET_DB_USER, process.env.TICKET_DB_PASSWORD);
createServiceDb(process.env.PAYMENT_DB_NAME, process.env.PAYMENT_DB_USER, process.env.PAYMENT_DB_PASSWORD);

EOJS
