#!/usr/bin/env bash
set -Eeuo pipefail
src="${1:-$(cd "$(dirname "$0")" && pwd)}"
if [[ "${EUID}" -ne 0 ]]; then echo 'Run as root.' >&2; exit 1; fi
for f in package.json package-lock.json server.js rollback.sh; do test -f "$src/$f" || { echo "Missing service file: $f" >&2; exit 2; }; done
available_kb="$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)"
if [[ ! "$available_kb" =~ ^[0-9]+$ || "$available_kb" -lt 358400 ]]; then echo 'Refusing install: MemAvailable is below 350 MiB.' >&2; exit 41; fi
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup="/var/backups/khatyar-radio-ws/$stamp"
install -d -o root -g root -m 0700 "$backup"
printf 'redis_active=%s\nradio_active=%s\ntimer_active=%s\n' "$(systemctl is-active redis-server 2>/dev/null || true)" "$(systemctl is-active khatyar-radio-ws 2>/dev/null || true)" "$(systemctl is-active khatyar-certbot-renew.timer 2>/dev/null || true)" > "$backup/state.txt"
for path in /etc/redis/redis.conf /etc/systemd/system/redis-server.service.d/20-khatyar-radio.conf /etc/systemd/system/khatyar-radio-ws.service /etc/khatyar-radio-ws.env /etc/systemd/system/khatyar-certbot-renew.service /etc/systemd/system/khatyar-certbot-renew.timer /usr/local/sbin/khatyar-radio-cert-permissions /usr/local/sbin/khatyar-radio-cert-renewed; do
  if [[ -e "$path" ]]; then mkdir -p "$backup/files$(dirname "$path")"; cp -a "$path" "$backup/files$path"; fi
done
if [[ -d /opt/khatyar-radio-ws ]]; then tar -czf "$backup/old-app.tar.gz" -C /opt/khatyar-radio-ws .; touch "$backup/old-app-existed"; fi
printf '%s\n' "$backup" > /var/lib/khatyar-radio-ws-last-backup
chmod 0600 /var/lib/khatyar-radio-ws-last-backup
trap 'bash "$src/rollback.sh" "$backup" || true' ERR
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends nodejs npm redis-server certbot python3-certbot-apache
if [[ ! -e "$backup/files/etc/redis/redis.conf" ]]; then mkdir -p "$backup/files/etc/redis"; cp -a /etc/redis/redis.conf "$backup/files/etc/redis/redis.conf"; fi
if ! command -v certbot >/dev/null 2>&1 || ! command -v apache2ctl >/dev/null 2>&1; then echo 'Certbot and Apache are required for automated IP-certificate issuance.' >&2; exit 43; fi
CERTBOT_BIN="$(command -v certbot)"
certbot_version="$("$CERTBOT_BIN" --version 2>&1 | sed -E 's/.* ([0-9]+\.[0-9]+(\.[0-9]+)?).*/\1/')"
if [[ "$(printf '%s\n' 5.4.0 "$certbot_version" | sort -V | head -n1)" != 5.4.0 ]]; then
  DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends snapd
  systemctl enable --now snapd.socket
  snap install core
  snap refresh core
  snap install --classic certbot
  CERTBOT_BIN=/snap/bin/certbot
fi
certbot_version="$("$CERTBOT_BIN" --version 2>&1 | sed -E 's/.* ([0-9]+\.[0-9]+(\.[0-9]+)?).*/\1/')"
if [[ "$(printf '%s\n' 5.4.0 "$certbot_version" | sort -V | head -n1)" != 5.4.0 ]]; then echo "Certbot >= 5.4.0 is required for trusted IP SAN certificates (found: $certbot_version)." >&2; exit 44; fi
ln -sfn "$CERTBOT_BIN" /usr/local/bin/khatyar-certbot
CERT_DIR=/etc/letsencrypt/live/khatyar-radio-ip
if [[ ! -s "$CERT_DIR/fullchain.pem" ]] ||
   ! openssl x509 -in "$CERT_DIR/fullchain.pem" -noout -checkip 94.184.25.243 >/dev/null 2>&1 ||
   ! openssl x509 -in "$CERT_DIR/fullchain.pem" -noout -checkend 86400 >/dev/null 2>&1; then
  "$CERTBOT_BIN" certonly --standalone --preferred-profile shortlived --ip-address 94.184.25.243 \
    --non-interactive --agree-tos --register-unsafely-without-email --cert-name khatyar-radio-ip \
    --pre-hook 'systemctl stop apache2' --post-hook 'systemctl start apache2'
fi
openssl x509 -in "$CERT_DIR/fullchain.pem" -noout -checkip 94.184.25.243 >/dev/null
openssl x509 -in "$CERT_DIR/fullchain.pem" -noout -checkend 86400 >/dev/null
if ! getent group ssl-cert >/dev/null; then echo 'TLS certificate group ssl-cert is unavailable.' >&2; exit 42; fi
if ! id -u khatyar-radio >/dev/null 2>&1; then useradd --system --home-dir /nonexistent --shell /usr/sbin/nologin --groups ssl-cert khatyar-radio; else usermod -a -G ssl-cert khatyar-radio; fi
install -d -o root -g khatyar-radio -m 0750 /opt/khatyar-radio-ws
install -o root -g khatyar-radio -m 0640 "$src/package.json" "$src/package-lock.json" "$src/server.js" /opt/khatyar-radio-ws/
if [[ -d "$src/scripts" ]]; then install -d -o root -g khatyar-radio -m 0750 /opt/khatyar-radio-ws/scripts; cp -a "$src/scripts/." /opt/khatyar-radio-ws/scripts/; chown -R root:khatyar-radio /opt/khatyar-radio-ws/scripts; chmod -R g+rX,o-rwx /opt/khatyar-radio-ws/scripts; fi
if [[ -d "$src/test" ]]; then install -d -o root -g khatyar-radio -m 0750 /opt/khatyar-radio-ws/test; cp -a "$src/test/." /opt/khatyar-radio-ws/test/; chown -R root:khatyar-radio /opt/khatyar-radio-ws/test; chmod -R g+rX,o-rwx /opt/khatyar-radio-ws/test; fi
npm ci --prefix /opt/khatyar-radio-ws --omit=dev --ignore-scripts --no-audit --no-fund
chown -R root:khatyar-radio /opt/khatyar-radio-ws
chmod -R g+rX,o-rwx /opt/khatyar-radio-ws
python3 - /etc/redis/redis.conf <<'PY'
import pathlib, re, sys
p = pathlib.Path(sys.argv[1])
lines = p.read_text().splitlines() if p.exists() else []
keys = ('bind', 'port', 'protected-mode', 'save', 'appendonly', 'maxmemory', 'maxmemory-policy')
lines = [line for line in lines if not any(re.match(r'^\s*' + re.escape(k) + r'(?:\s|$)', line) for k in keys)]
lines += ['bind 127.0.0.1 ::1', 'port 6379', 'protected-mode yes', 'save ""', 'appendonly no', 'maxmemory 32mb', 'maxmemory-policy allkeys-lru']
p.write_text('\n'.join(lines) + '\n')
PY
install -d -o root -g root -m 0755 /etc/systemd/system/redis-server.service.d
cat > /etc/systemd/system/redis-server.service.d/20-khatyar-radio.conf <<'UNIT'
[Service]
MemoryMax=64M
CPUQuota=10%
TasksMax=128
UNIT
cat > /etc/khatyar-radio-ws.env <<'ENV'
KHATYAR_RADIO_TLS_CERT=/etc/letsencrypt/live/khatyar-radio-ip/fullchain.pem
KHATYAR_RADIO_TLS_KEY=/etc/letsencrypt/live/khatyar-radio-ip/privkey.pem
KHATYAR_RADIO_WS_HOST=0.0.0.0
KHATYAR_RADIO_WS_PORT=9443
KHATYAR_RADIO_WS_MAX_CLIENTS=24
KHATYAR_RADIO_REDIS_URL=redis://127.0.0.1:6379
ENV
chown root:khatyar-radio /etc/khatyar-radio-ws.env
chmod 0640 /etc/khatyar-radio-ws.env
cat > /usr/local/sbin/khatyar-radio-cert-permissions <<'PERMISSIONS'
#!/bin/sh
set -eu
group=ssl-cert
for path in /etc/letsencrypt/live /etc/letsencrypt/live/khatyar-radio-ip /etc/letsencrypt/archive /etc/letsencrypt/archive/khatyar-radio-ip; do
  test -d "$path" || { echo "Missing TLS directory: $path" >&2; exit 1; }
  chgrp "$group" "$path"
  chmod 0750 "$path"
done
for link in /etc/letsencrypt/live/khat-yar.ir/fullchain.pem /etc/letsencrypt/live/khat-yar.ir/privkey.pem; do
  target="$(readlink -f "$link")"
  case "$target" in /etc/letsencrypt/archive/khatyar-radio-ip/*) ;; *) echo 'TLS target is outside the Khatyar certificate archive.' >&2; exit 1 ;; esac
  test -f "$target" || { echo 'TLS target is not a regular file.' >&2; exit 1; }
  chgrp "$group" "$target"
  chmod 0640 "$target"
done
PERMISSIONS
chmod 0750 /usr/local/sbin/khatyar-radio-cert-permissions
/usr/local/sbin/khatyar-radio-cert-permissions
cat > /etc/systemd/system/khatyar-radio-ws.service <<'UNIT'
[Unit]
Description=Khatyar radio WebSocket notification relay
After=network.target redis-server.service
Requires=redis-server.service
StartLimitIntervalSec=60
StartLimitBurst=5

[Service]
Type=simple
User=khatyar-radio
Group=khatyar-radio
SupplementaryGroups=ssl-cert
WorkingDirectory=/opt/khatyar-radio-ws
EnvironmentFile=/etc/khatyar-radio-ws.env
Environment=NODE_OPTIONS=--max-old-space-size=48
ExecStart=/usr/bin/node /opt/khatyar-radio-ws/server.js
Restart=on-failure
RestartSec=2
TimeoutStopSec=10
MemoryMax=96M
MemorySwapMax=0
CPUQuota=35%
TasksMax=48
LimitNOFILE=4096
NoNewPrivileges=true
PrivateTmp=true
PrivateDevices=true
ProtectSystem=strict
ProtectHome=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
CapabilityBoundingSet=

[Install]
WantedBy=multi-user.target
UNIT
cat > /usr/local/sbin/khatyar-radio-cert-renewed <<'HOOK'
#!/bin/sh
set -eu
/usr/local/sbin/khatyar-radio-cert-permissions
systemctl try-restart khatyar-radio-ws.service || true
HOOK
chmod 0750 /usr/local/sbin/khatyar-radio-cert-renewed
cat > /etc/systemd/system/khatyar-certbot-renew.service <<'UNIT'
[Unit]
Description=Renew Khatyar TLS certificates

[Service]
Type=oneshot
ExecStart=/usr/local/bin/khatyar-certbot renew --quiet --pre-hook 'systemctl stop apache2' --post-hook 'systemctl start apache2' --deploy-hook /usr/local/sbin/khatyar-radio-cert-renewed
UNIT
cat > /etc/systemd/system/khatyar-certbot-renew.timer <<'UNIT'
[Unit]
Description=Daily Khatyar TLS renewal check

[Timer]
OnCalendar=daily
RandomizedDelaySec=30m
Persistent=true

[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl restart redis-server
systemctl enable --now khatyar-radio-ws.service
systemctl enable --now khatyar-certbot-renew.timer
systemctl is-active --quiet redis-server
systemctl is-active --quiet khatyar-radio-ws.service
systemctl is-active --quiet khatyar-certbot-renew.timer
trap - ERR
echo "Installed radio relay with 32 MiB Redis data cap, 64 MiB Redis cgroup cap, 48 MiB Node heap, 96 MiB Node cgroup cap; backup=$backup"
