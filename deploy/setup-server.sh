#!/usr/bin/env bash
# Prepares a new Ubuntu 24.04 server. Run once as root, from /opt/coach-crm/deploy (running it again is harmless):
# Docker, firewall, automatic security updates, key-only SSH, the « crm » user and the timers.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
here="$(cd "$(dirname "$0")" && pwd)"
[ "$here" = /opt/coach-crm/deploy ] || { echo "The project must be in /opt/coach-crm (now: $here)."; exit 1; }
. /etc/os-release
[ "$ID" = ubuntu ] || { echo "Made for Ubuntu (this is $ID)."; exit 1; }
export DEBIAN_FRONTEND=noninteractive

echo "→ System updates and Docker"
apt-get update -q
apt-get install -yq ca-certificates curl git ufw unattended-upgrades
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $VERSION_CODENAME stable" >/etc/apt/sources.list.d/docker.list
apt-get update -q
apt-get install -yq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker

echo "→ Security fixes every night, restart at 04:30 when one needs it"
cat >/etc/apt/apt.conf.d/52coach-crm <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
CONF

echo "→ Firewall: SSH and the website only"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443
ufw --force enable

echo "→ « crm » user"
id crm >/dev/null 2>&1 || useradd --system --create-home --shell /bin/bash crm
usermod -aG docker crm
chown -R crm:crm /opt/coach-crm

echo "→ SSH"
# Only once a key is in place for an account that can log in, or nobody could come back in.
admin="${SUDO_USER:-root}"
if [ -s "$(getent passwd "$admin" | cut -d: -f6)/.ssh/authorized_keys" ]; then
  # « 00- »: SSH keeps the first value it reads, and the provider's own file may allow passwords.
  printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\n' >/etc/ssh/sshd_config.d/00-coach-crm.conf
  mkdir -p /run/sshd
  sshd -t
  systemctl reload-or-restart ssh
  echo "  passwords refused, keys only"
else
  echo "  ! no SSH key for $admin: passwords stay allowed. Add a key, then run this script again."
fi

echo "→ Timers"
install -m 644 "$here"/systemd/crm-* /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now crm-jobs.timer crm-backup.timer crm-restore-test.timer crm-cleanup.timer
echo "✓ Server ready. Next: fill in deploy/.env, then sudo -iu crm /opt/coach-crm/deploy/deploy.sh"
