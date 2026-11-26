#!/usr/bin/env bash
# Restaura un respaldo en una base de datos VACÍA. Requiere psql (postgresql-client).
# Uso:  DATABASE_URL="postgresql://..." scripts/restaurar.sh respaldos/lectoescritura-AAAAMMDD-HHMM.sql.gz
set -euo pipefail
: "${DATABASE_URL:?Define DATABASE_URL}"; archivo="${1:?Indica el archivo de respaldo}"
echo "Esto cargará '$archivo' en la base indicada. Debe estar vacía. Escribe SI para continuar:"; read -r r
[ "$r" = "SI" ] || { echo "Cancelado."; exit 1; }
gunzip -c "$archivo" | psql --set ON_ERROR_STOP=on "$DATABASE_URL"
