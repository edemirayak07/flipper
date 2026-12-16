#!/usr/bin/env bash
# Downloads the free DB-IP "IP to City Lite" database (CC BY 4.0, https://db-ip.com) used for the
# country / city breakdown in /admin. A new edition comes out every month; setup.sh installs a
# monthly timer that runs this script. The app picks up the new file on restart.
set -euo pipefail

APP_DIR=/opt/delphin-web-chat
DEST="$APP_DIR/data/dbip-city-lite.mmdb"
mkdir -p "$APP_DIR/data"
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT

for month in "$(date +%Y-%m)" "$(date -d '-1 month' +%Y-%m)"; do
  if curl -fsSL "https://download.db-ip.com/free/dbip-city-lite-$month.mmdb.gz" | gunzip > "$TMP" && [ -s "$TMP" ]; then
    install -m 644 "$TMP" "$DEST"
    chown -R delphin:delphin "$APP_DIR/data" 2>/dev/null || true
    echo "IP konum veritabanı güncellendi ($month)"
    systemctl restart delphin-web-chat 2>/dev/null || true
    exit 0
  fi
done
echo "IP konum veritabanı indirilemedi" >&2
exit 1
