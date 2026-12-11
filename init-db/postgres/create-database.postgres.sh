
#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --set=dbarticle_user="$DBARTICLE_USER" \
  --set=dbarticle_password="$DBARTICLE_PASSWORD" \
  --set=dbarticle_name="$DBARTICLE_NAME" \
  --set=dbcommand_user="$DBCOMMAND_USER" \
  --set=dbcommand_password="$DBCOMMAND_PASSWORD" \
  --set=dbcommand_name="$DBCOMMAND_NAME" <<'EOSQL'

CREATE ROLE :"dbarticle_user" LOGIN PASSWORD :'dbarticle_password';
CREATE DATABASE :"dbarticle_name" OWNER :"dbarticle_user";

CREATE ROLE :"dbcommand_user" LOGIN PASSWORD :'dbcommand_password';
CREATE DATABASE :"dbcommand_name" OWNER :"dbcommand_user";

REVOKE CONNECT ON DATABASE :"dbarticle_name" FROM PUBLIC;
REVOKE CONNECT ON DATABASE :"dbcommand_name" FROM PUBLIC;

GRANT CONNECT ON DATABASE :"dbarticle_name" TO :"dbarticle_user";
GRANT CONNECT ON DATABASE :"dbcommand_name" TO :"dbcommand_user";

EOSQL