#!/usr/bin/env bash
# Respaldo manual de la base de datos. Requiere pg_dump (paquete postgresql-client).
# Uso:  DATABASE_URL="postgresql://usuario:clave@host:5432/lectoescritura" scripts/respaldo.sh [carpeta]
set -euo pipefail
: "${DATABASE_URL:?Define DATABASE_URL con la conexión a la base de datos}"
destino="${1:-respaldos}"; mkdir -p "$destino"
archivo="$destino/lectoescritura-$(date +%Y%m%d-%H%M).sql.gz"
pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip > "$archivo.tmp"
mv "$archivo.tmp" "$archivo"
echo "Respaldo creado: $archivo ($(du -h "$archivo" | cut -f1))"
