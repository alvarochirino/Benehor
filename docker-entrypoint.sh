#!/bin/sh
# =====================================================================
# Arranque del contenedor (Railway, Docker Compose o cualquier host Docker)
#   1. Prepara la carpeta de archivos (volumen persistente) con permisos para el usuario «node».
#   2. Aplica las migraciones pendientes.
#   3. Siembra según SEMILLA:
#        produccion (por defecto) → lotes, perfiles y permisos; crea el super usuario
#                                   de ADMIN_EMAIL / ADMIN_PASSWORD si aún no hay ninguno.
#        demo                     → además los datos ficticios y los 13 usuarios de prueba, solo la
#                                   primera vez (no usar con datos reales).
#        no                       → no siembra.
#   4. Inicia el servidor.
# =====================================================================
set -e

ALMACEN="${STORAGE_DIR:-backend/almacenamiento}"
case "$ALMACEN" in /*) ;; *) ALMACEN="/app/$ALMACEN" ;; esac

# Los volúmenes de Railway se montan como root: ajustar permisos y continuar como «node».
if [ "$(id -u)" = "0" ]; then
  mkdir -p "$ALMACEN"
  if [ "$(stat -c %u "$ALMACEN")" != "$(id -u node)" ]; then chown -R node:node "$ALMACEN"; fi
  exec su-exec node "$0" "$@"
fi

cd /app/backend

SEMILLA="${SEMILLA:-produccion}"

echo "→ Migraciones"
node scripts/migrar.js

case "$SEMILLA" in
  demo)       echo "→ Semilla de demostración"; node scripts/sembrar.js --si-vacia ;;
  produccion) echo "→ Semilla de producción";   node scripts/sembrar.js --produccion ;;
  no|ninguna) echo "→ Semilla omitida (SEMILLA=$SEMILLA)" ;;
  *)          echo "SEMILLA desconocida: $SEMILLA (use produccion, demo o no)"; exit 1 ;;
esac

echo "→ Servidor"
exec node src/server.js
