#!/usr/bin/env bash
set -Eeuo pipefail

# VUNVAULT frontend-only branch runner.
# Run from the repository root:
#   bash scripts/frontend-only-dev.sh local
#   bash scripts/frontend-only-dev.sh tunnel
#   bash scripts/frontend-only-dev.sh stop

MODE="${1:-tunnel}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOME_DIR="$HOME"
LOG_DIR="$HOME_DIR/vu-frontend-only-logs"
API_DIR="$HOME_DIR/vu/apps/api"
API_ENV="$API_DIR/.env"
FRONTEND_PID="$LOG_DIR/frontend.pid"
TUNNEL_PID="$LOG_DIR/cloudflared.pid"
TUNNEL_LOG="$LOG_DIR/cloudflared.log"
FRONTEND_LOG="$LOG_DIR/frontend.log"
API_BACKUP_POINTER="$LOG_DIR/api-env-backup.path"
API_BACKUP_PREFIX="$API_ENV.backup-frontend-only-"

say() { printf '\n[%s] %s\n' "$(date '+%H:%M:%S')" "$*"; }
die() { echo "ERROR: $*" >&2; exit 1; }

stop_frontend() {
  if [[ -f "$FRONTEND_PID" ]]; then
    kill "$(cat "$FRONTEND_PID")" 2>/dev/null || true
    rm -f "$FRONTEND_PID"
  fi
  if command -v fuser >/dev/null 2>&1; then
    fuser -k 3000/tcp 2>/dev/null || true
  fi
}

stop_tunnel() {
  if [[ -f "$TUNNEL_PID" ]]; then
    kill "$(cat "$TUNNEL_PID")" 2>/dev/null || true
    rm -f "$TUNNEL_PID"
  fi
}

if [[ "$MODE" == "stop" ]]; then
  say "Stopping this frontend and its Cloudflare tunnel"
  stop_frontend
  stop_tunnel

  saved_backup=""
  [[ -f "$API_BACKUP_POINTER" ]] && saved_backup="$(cat "$API_BACKUP_POINTER")"
  if [[ -n "$saved_backup" && -f "$saved_backup" ]]; then
    cp "$saved_backup" "$API_ENV"
    rm -f "$API_BACKUP_POINTER"
    say "Restored production API environment from $saved_backup"
    if pm2 describe server >/dev/null 2>&1 && [[ -d "$API_DIR" ]]; then
      pm2 restart server --update-env
    else
      say "PM2 server process not found; API environment restored but not restarted"
    fi
  else
    say "No frontend-only API backup found; production API environment left unchanged"
  fi
  say "Stop complete. Production API process is not stopped."
  exit 0
fi

[[ "$MODE" == "local" || "$MODE" == "tunnel" ]] || die "Usage: $0 [local|tunnel|stop]"
cd "$ROOT"

[[ -f package.json && -f pnpm-workspace.yaml ]] || die "Run this script from a VUNVAULT workspace clone."
[[ "$(git branch --show-current)" == "frontend-only" ]] || die "Expected branch frontend-only; found $(git branch --show-current)."
command -v node >/dev/null 2>&1 || die "Node.js is missing."
command -v pnpm >/dev/null 2>&1 || die "pnpm is missing."
command -v curl >/dev/null 2>&1 || die "curl is missing."

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[[ "$NODE_MAJOR" == "22" ]] || die "Node.js 22 is required; found $(node --version)."
[[ "$(pnpm --version)" == "12.11.2" ]] || die "pnpm 12.11.2 is required; found $(pnpm --version)."

mkdir -p "$LOG_DIR"

if curl -fsS --max-time 2 http://127.0.0.1:3000 >/dev/null 2>&1; then
  die "Port 3000 is already serving a site. Stop it before starting this clone."
fi

if [[ "$MODE" == "tunnel" ]]; then
  command -v cloudflared >/dev/null 2>&1 || die "cloudflared is required for tunnel mode."
  [[ -f "$API_ENV" ]] || die "Production API env not found at $API_ENV; refusing to modify API CORS."
  pm2 describe server >/dev/null 2>&1 || die "PM2 process 'server' not found; refusing to modify production API."
  pm2 describe server | grep -F "$API_DIR" >/dev/null || die "PM2 'server' does not point to $API_DIR; refusing to restart it."
fi

if [[ -f .npmrc ]] && grep -qE '^prefix=' .npmrc; then
  say "Removing incompatible developer-specific .npmrc prefix from this clone"
  rm -f .npmrc
fi

say "Installing frontend and its workspace dependencies"
pnpm install --filter web... --no-frozen-lockfile

TS_VERSION="$(pnpm --filter web exec tsc --version 2>/dev/null | tail -n1 | awk '{print $NF}')"
[[ "$TS_VERSION" == "5.9.3" ]] || die "Expected frontend TypeScript 5.9.3, found '$TS_VERSION'."

SITE_URL="http://localhost:3000"

if [[ "$MODE" == "tunnel" ]]; then
  say "Starting Cloudflare Quick Tunnel"
  stop_tunnel
  cloudflared tunnel --no-autoupdate --url http://127.0.0.1:3000 >"$TUNNEL_LOG" 2>&1 &
  echo "$!" > "$TUNNEL_PID"

  for _ in $(seq 1 45); do
    SITE_URL="$(grep -Eo 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | head -n1 || true)"
    [[ -n "$SITE_URL" ]] && break
    sleep 1
  done
  [[ -n "$SITE_URL" ]] || { tail -n 60 "$TUNNEL_LOG"; die "Could not obtain a Cloudflare Quick Tunnel URL."; }

  say "Backing up production API environment"
  BACKUP_PATH="$API_BACKUP_PREFIX$(date +%Y%m%d-%H%M%S)"
  cp "$API_ENV" "$BACKUP_PATH"
  printf "%s\\n" "$BACKUP_PATH" > "$API_BACKUP_POINTER"

  say "Adding tunnel origin to production API WEB_ORIGIN (preserving other origins)"
  python3 - "$API_ENV" "$SITE_URL" <<'PY'
from pathlib import Path
import sys
p = Path(sys.argv[1])
new_origin = sys.argv[2]
lines = p.read_text().splitlines()
out = []
found = False
for line in lines:
    if line.startswith("WEB_ORIGIN="):
        if found:
            continue
        value = line.split("=", 1)[1].strip().strip('"').strip("'")
        origins = [x.strip().strip('"').strip("'") for x in value.split(",") if x.strip()]
        if new_origin not in origins:
            origins.append(new_origin)
        out.append("WEB_ORIGIN=" + ",".join(origins))
        found = True
    else:
        out.append(line)
if not found:
    out.append("WEB_ORIGIN=http://localhost:3000,https://vunvault.com," + new_origin)
p.write_text("\n".join(out) + "\n")
PY
fi

say "Writing frontend public environment"
cat > apps/web/.env.local <<EOF
NEXT_PUBLIC_API_URL=https://api.vunvault.com
NEXT_PUBLIC_SITE_URL=$SITE_URL
NEXT_PUBLIC_API_MOCKING=disabled
EOF

if [[ "$MODE" == "tunnel" ]]; then
  say "Restarting the confirmed production API process to load CORS allow-list"
  pm2 restart server --update-env
fi

say "Starting frontend on port 3000"
nohup pnpm --filter web exec next dev --turbopack --hostname 0.0.0.0 --port 3000 >"$FRONTEND_LOG" 2>&1 &
echo "$!" > "$FRONTEND_PID"

for _ in $(seq 1 60); do
  if curl -fsS --max-time 2 http://127.0.0.1:3000 >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

curl -I --max-time 10 http://127.0.0.1:3000 || {
  tail -n 80 "$FRONTEND_LOG"
  die "Frontend did not become ready. See $FRONTEND_LOG"
}

say "Frontend is running"
echo "Local:      http://localhost:3000"
echo "Public:     $SITE_URL"
echo "API:        https://api.vunvault.com"
echo "Frontend log: $FRONTEND_LOG"
if [[ "$MODE" == "tunnel" ]]; then
  echo "Tunnel log: $TUNNEL_LOG"
  echo "To stop and restore the production API env: bash scripts/frontend-only-dev.sh stop"
else
  echo "To stop: bash scripts/frontend-only-dev.sh stop"
fi
