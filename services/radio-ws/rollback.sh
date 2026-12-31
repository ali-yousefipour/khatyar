#!/usr/bin/env bash
set -Eeuo pipefail
if [[ "${EUID}" -ne 0 ]]; then echo 'Run as root.' >&2; exit 1; fi
backup="${1:-$(cat /var/lib/khatyar-radio-ws-last-backup 2>/dev/null || true)}"
test -n "$backup" && test -d "$backup" || { echo 'A valid service backup path is required.' >&2; exit 2; }
systemctl disable --now khatyar-radio-ws.service khatyar-certbot-renew.timer 2>/dev/null || true
for path in /etc/redis/redis.conf /etc/systemd/system/redis-server.service.d/20-khatyar-radio.conf /etc/systemd/system/khatyar-radio-ws.service /etc/khatyar-radio-ws.env /etc/systemd/system/khatyar-certbot-renew.service /etc/systemd/system/khatyar-certbot-renew.timer /usr/local/sbin/khatyar-radio-cert-renewed; do
  saved="$backup/files$path"
  if [[ -e "$saved" ]]; then install -D -o root -g root -m "$(stat -c '%a' "$saved")" "$saved" "$path"; else rm -f "$path"; fi
done
if [[ -d /opt/khatyar-radio-ws ]]; then mv /opt/khatyar-radio-ws "$backup/failed-app"; fi
if [[ -e "$backup/old-app-existed" ]]; then install -d -m 0755 /opt/khatyar-radio-ws; tar -xzf "$backup/old-app.tar.gz" -C /opt/khatyar-radio-ws; fi
systemctl daemon-reload
if grep -q '^redis_active=active$' "$backup/state.txt"; then systemctl restart redis-server; else systemctl stop redis-server 2>/dev/null || true; fi
if grep -q '^radio_active=active$' "$backup/state.txt"; then systemctl enable --now khatyar-radio-ws.service; fi
if grep -q '^timer_active=active$' "$backup/state.txt"; then systemctl enable --now khatyar-certbot-renew.timer; fi
echo "Rollback restored the saved Redis/service configuration from $backup."
