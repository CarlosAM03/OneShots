#!/bin/sh
set -eu
# Sólo en un volumen nuevo. La contraseña generada es hexadecimal.
case "${APP_DB_PASSWORD:-}" in ''|*[!0-9a-f]*) echo "APP_DB_PASSWORD debe ser hexadecimal" >&2; exit 1;; esac
[ "${#APP_DB_PASSWORD}" -ge 48 ] || exit 1
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --set=app_password="$APP_DB_PASSWORD" <<'SQL'
CREATE ROLE oneshots_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD :'app_password';
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO oneshots_app;
GRANT CONNECT ON DATABASE oneshots TO oneshots_app;
SQL

