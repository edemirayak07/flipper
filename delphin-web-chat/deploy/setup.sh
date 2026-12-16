#!/usr/bin/env bash
# One-shot setup for a fresh Hetzner (Ubuntu 24.04) server. Run as root after copying
# the project to /opt/delphin-web-chat:
#
#   bash /opt/delphin-web-chat/deploy/setup.sh                 -> https://<ip-with-dashes>.sslip.io
#   bash /opt/delphin-web-chat/deploy/setup.sh chat.example.com -> your own domain (A record -> server IP)
#
# Safe to run again (e.g. after uploading a new version): it only restarts the app.
set -euo pipefail

APP_DIR=/opt/delphin-web-chat
DOMAIN="${1:-}"

if [ ! -f "$APP_DIR/server.mjs" ]; then echo "Proje $APP_DIR içinde bulunamadı."; exit 1; fi
if [ ! -f "$APP_DIR/.env" ]; then echo "$APP_DIR/.env yok (GENERIC_CHANNEL_ID / GENERIC_SIGNING_SECRET)."; exit 1; fi

# Free hostname that resolves to the IP, so Let's Encrypt can issue a cert without a domain.
# It keeps working next to a real domain, so links shared earlier do not break.
IP=$(curl -4 -fsS https://api.ipify.org)
SSLIP="${IP//./-}.sslip.io"
DOMAIN="${DOMAIN:-$SSLIP}"
SITES="$DOMAIN"
[ "$DOMAIN" != "$SSLIP" ] && SITES="$DOMAIN, $SSLIP"

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq curl ca-certificates caddy

# Ubuntu's own nodejs is too old for --env-file; use the NodeSource 22.x build.
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -yq nodejs
fi

# Dependencies (Claude SDK for the weekly "what do guests ask" report).
(cd "$APP_DIR" && npm install --omit=dev --no-audit --no-fund --loglevel=error) || echo "UYARI: npm install başarısız; AI soru raporu çalışmaz, sohbet etkilenmez."

id delphin >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin delphin
sed -i 's/\r$//' "$APP_DIR/.env"   # .env edited on Windows
chown -R delphin:delphin "$APP_DIR"
chmod 600 "$APP_DIR/.env"

cat > /etc/systemd/system/delphin-web-chat.service <<EOF
[Unit]
Description=Delphin web chat (Flipper)
After=network-online.target
Wants=network-online.target

[Service]
User=delphin
WorkingDirectory=$APP_DIR
Environment=HOST=127.0.0.1
ExecStart=/usr/bin/node --env-file=$APP_DIR/.env server.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

PORT=$(grep -E '^PORT=' "$APP_DIR/.env" | cut -d= -f2 | tr -d '"' || true)
cat > /etc/caddy/Caddyfile <<EOF
$SITES {
	encode gzip
	reverse_proxy 127.0.0.1:${PORT:-3000}
}
EOF

# Watchdog: systemd already restarts a crashed process; this also catches a hung one.
cat > /etc/systemd/system/delphin-web-chat-watchdog.service <<EOF
[Unit]
Description=Restart Delphin web chat if /healthz stops answering

[Service]
Type=oneshot
ExecStart=/bin/sh -c 'curl -fsS -m 10 http://127.0.0.1:${PORT:-3000}/healthz >/dev/null || { echo "healthz failed, restarting"; systemctl restart delphin-web-chat; }'
EOF
cat > /etc/systemd/system/delphin-web-chat-watchdog.timer <<EOF
[Unit]
Description=Check Delphin web chat every 2 minutes

[Timer]
OnBootSec=2min
OnUnitActiveSec=2min

[Install]
WantedBy=timers.target
EOF

# IP -> country / city database for the /admin dashboard, refreshed monthly.
sed -i 's/\r$//' "$APP_DIR/deploy/geoip-update.sh"
[ -s "$APP_DIR/data/dbip-city-lite.mmdb" ] || bash "$APP_DIR/deploy/geoip-update.sh" || echo "UYARI: IP konum veritabanı indirilemedi, panelde ülke/şehir boş kalır."
cat > /etc/systemd/system/delphin-geoip-update.service <<EOF
[Unit]
Description=Refresh DB-IP city database for Delphin web chat

[Service]
Type=oneshot
ExecStart=/bin/bash $APP_DIR/deploy/geoip-update.sh
EOF
cat > /etc/systemd/system/delphin-geoip-update.timer <<EOF
[Unit]
Description=Monthly DB-IP refresh

[Timer]
OnCalendar=*-*-05 04:00
Persistent=true

[Install]
WantedBy=timers.target
EOF

if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow 80,443/tcp; fi

systemctl daemon-reload
systemctl enable delphin-web-chat >/dev/null
systemctl restart delphin-web-chat
systemctl enable --now delphin-web-chat-watchdog.timer >/dev/null
systemctl enable --now delphin-geoip-update.timer >/dev/null
systemctl enable caddy >/dev/null
systemctl reload-or-restart caddy

sleep 2
systemctl is-active --quiet delphin-web-chat || { journalctl -u delphin-web-chat -n 30 --no-pager; exit 1; }

echo
echo "Hazır:            https://$DOMAIN"
echo "NLPearl Outbound: https://$DOMAIN/webhook/pearl"
echo "Sağlık kontrolü:  https://$DOMAIN/healthz  (UptimeRobot'a bu adresi ekleyin)"
echo "Yönetim paneli:   https://$DOMAIN/admin  (.env'de ADMIN_PASSWORD gerekli)"
echo "Loglar:           journalctl -u delphin-web-chat -f"
