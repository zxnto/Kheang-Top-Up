#!/usr/bin/env bash
# Installs or updates the store on an Ubuntu/Debian server. Run as root from /opt/topup.
# deploy.ps1 runs this for you after every upload. Safe to run again and again:
# your .env and data/ (orders) are never overwritten.
#
#   bash deploy/install.sh [your.domain.com]
set -euo pipefail

APP=/opt/topup
DOMAIN="${1:-}"
cd "$APP"

if [ -n "$DOMAIN" ] && ! [[ "$DOMAIN" =~ ^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]]; then
  echo "Not a valid domain: $DOMAIN" >&2
  exit 1
fi

say() { printf '\n==> %s\n' "$*"; }

# ---------- system packages (first time only) ----------
node_major() { command -v node >/dev/null && node -p 'process.versions.node.split(".")[0]' || echo 0; }
need_apt=0
[ "$(node_major)" -ge 22 ] || need_apt=1
command -v caddy   >/dev/null || need_apt=1
command -v sqlite3 >/dev/null || need_apt=1

if [ "$need_apt" = 1 ]; then
  say "Installing Node.js 24, Caddy and sqlite3"
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -q
  apt-get install -y -q curl ca-certificates
  if [ "$(node_major)" -lt 22 ]; then
    curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
    apt-get install -y -q nodejs
  fi
  apt-get install -y -q caddy sqlite3
fi

# ---------- app user, dependencies, files ----------
id topup >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin topup

say "Installing app dependencies"
npm install --omit=dev --no-fund --no-audit --loglevel=error

# Hidden Chromium for ABA KHQR (opens your ABA payment link). Same version as playwright-core in package.json.
say "Installing Chromium for ABA KHQR (first time takes a few minutes)"
PLAYWRIGHT_BROWSERS_PATH="$APP/browsers" npx --yes playwright-core install --with-deps --only-shell chromium

mkdir -p data backups
if [ ! -f .env ]; then
  cp .env.example .env
  say "Created .env from .env.example"
fi

if [ -n "$DOMAIN" ]; then
  say "Setting up HTTPS for $DOMAIN"
  sed "s/{DOMAIN}/$DOMAIN/g" deploy/Caddyfile > /etc/caddy/Caddyfile
  systemctl enable caddy >/dev/null 2>&1 || true
  systemctl reload caddy 2>/dev/null || systemctl restart caddy
  sed -i "s#^PUBLIC_URL=.*#PUBLIC_URL=https://$DOMAIN#" .env
  sed -i "s#^TRUST_PROXY=.*#TRUST_PROXY=1#" .env
fi

chown -R topup:topup "$APP"
chmod 600 .env

# ---------- service, daily backup, firewall ----------
install -m 644 deploy/topup.service /etc/systemd/system/topup.service
install -m 755 deploy/backup.sh /etc/cron.daily/topup-backup
systemctl daemon-reload
systemctl enable topup >/dev/null 2>&1

if command -v ufw >/dev/null; then
  ufw allow 22/tcp >/dev/null   # SSH: change this if your server uses another SSH port
  ufw allow 80/tcp >/dev/null
  ufw allow 443/tcp >/dev/null
  ufw --force enable >/dev/null
fi

# ---------- start (only once .env is filled in) ----------
missing=()
grep -q '^ROSLD_API_KEY=rldp_put_your_key_here' .env && missing+=("ROSLD_API_KEY")
grep -q '^PUBLIC_URL=https://your-domain.com' .env && missing+=("PUBLIC_URL")

if [ ${#missing[@]} -gt 0 ]; then
  systemctl stop topup 2>/dev/null || true
  say "Almost done. Fill in these settings, then start the store:"
  printf '   - %s\n' "${missing[@]}"
  echo "   nano /opt/topup/.env"
  echo "   systemctl restart topup"
  exit 0
fi

systemctl restart topup
sleep 2
if systemctl is-active --quiet topup; then
  say "Store is running."
  grep '^PUBLIC_URL=' .env | sed 's/^PUBLIC_URL=/   /'
  if grep -Eq '^ADMIN_PASSWORD=\s*$' .env; then echo "   (Tip: set ADMIN_PASSWORD in .env to turn on /admin)"; fi
  if ! grep -Eq '^ABA_PAY_LINK=https://link\.payway\.com\.kh/' .env; then
    echo "   ABA KHQR IS OFF until you set ABA_PAY_LINK (your ABA payment link) in .env"
  fi
else
  say "The store did not start. Last log lines:"
  journalctl -u topup -n 30 --no-pager
  exit 1
fi
