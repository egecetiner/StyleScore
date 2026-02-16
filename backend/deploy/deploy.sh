#!/bin/bash
set -euo pipefail

# ============================================================
# StyleScore — Phase 1 Deploy Script
# Tek VM'e Docker image push + container restart.
# Kullanım: ./deploy.sh [version_tag]
# ============================================================

export PROJECT_ID="${PROJECT_ID:-project-8ab02653-9295-4106-88a}"
export REGION="${REGION:-europe-west1}"
export ZONE="${ZONE:-europe-west1-b}"
VM_NAME="${VM_NAME:-stylescore-vm}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")"

# Version tag
VERSION="${1:-v$(date +%Y%m%d%H%M%S)}"
IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/stylescore/backend:$VERSION"
LATEST_IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/stylescore/backend:latest"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  StyleScore Deploy — Phase 1"
echo "  Version: $VERSION"
echo "  VM:      $VM_NAME"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Docker Auth ───────────────────────────────────────────
echo ""
echo "▶ Authenticating Docker with Artifact Registry..."
gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet

# ── Build ─────────────────────────────────────────────────
echo ""
echo "▶ Building Docker image..."
docker build --platform linux/amd64 --no-cache -t "$IMAGE" -t "$LATEST_IMAGE" "$BACKEND_DIR"

# ── Push ──────────────────────────────────────────────────
echo ""
echo "▶ Pushing Docker image..."
docker push "$IMAGE"
docker push "$LATEST_IMAGE"

# ── Config dosyalarını VM'e kopyala ───────────────────────
echo ""
echo "▶ Uploading config files to VM..."
gcloud compute scp \
  "$SCRIPT_DIR/docker-compose.prod.yml" \
  "$SCRIPT_DIR/.env.production" \
  "$SCRIPT_DIR/nginx.conf" \
  "$SCRIPT_DIR/nginx-initial.conf" \
  "$VM_NAME:/home/stylescore/" \
  --zone="$ZONE"

# ── VM'de container güncelle ──────────────────────────────
echo ""
echo "▶ Updating containers on VM..."
gcloud compute ssh "$VM_NAME" --zone="$ZONE" --command="
  cd /home/stylescore

  NETWORK=stylescore-net

  # Auth Artifact Registry
  docker-credential-gcr configure-docker --registries=$REGION-docker.pkg.dev 2>/dev/null || true

  # Pull latest images
  docker pull $LATEST_IMAGE
  docker pull redis:7-alpine
  docker pull gcr.io/cloud-sql-connectors/cloud-sql-proxy:2.14.3
  docker pull nginx:alpine
  docker pull certbot/certbot

  # Stop & remove existing containers
  echo 'Stopping existing containers...'
  docker stop stylescore-app stylescore-cloud-sql-proxy stylescore-redis stylescore-nginx stylescore-certbot 2>/dev/null || true
  docker rm   stylescore-app stylescore-cloud-sql-proxy stylescore-redis stylescore-nginx stylescore-certbot 2>/dev/null || true

  # Create network if not exists
  docker network inspect \$NETWORK >/dev/null 2>&1 || docker network create \$NETWORK

  # ── Redis ──
  echo 'Starting Redis...'
  docker run -d \\
    --name stylescore-redis \\
    --network \$NETWORK \\
    --network-alias redis \\
    --restart unless-stopped \\
    -v redis_data:/data \\
    --health-cmd 'redis-cli ping' \\
    --health-interval 10s \\
    --health-timeout 5s \\
    --health-retries 5 \\
    --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 \\
    redis:7-alpine \\
    redis-server --appendonly yes --maxmemory 128mb --maxmemory-policy noeviction

  # Wait for Redis to be ready
  echo 'Waiting for Redis...'
  sleep 3

  # ── Cloud SQL Auth Proxy ──
  echo 'Starting Cloud SQL Auth Proxy...'
  docker run -d \\
    --name stylescore-cloud-sql-proxy \\
    --network \$NETWORK \\
    --network-alias cloud-sql-proxy \\
    --restart unless-stopped \\
    --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 \\
    gcr.io/cloud-sql-connectors/cloud-sql-proxy:2.14.3 \\
    --address 0.0.0.0 \\
    --port 5432 \\
    --private-ip \\
    project-8ab02653-9295-4106-88a:europe-west1:stylescore-db

  # Wait for Cloud SQL Proxy to be ready
  echo 'Waiting for Cloud SQL Proxy...'
  sleep 3

  # ── App ──
  echo 'Starting App...'
  docker run -d \\
    --name stylescore-app \\
    --network \$NETWORK \\
    --network-alias app \\
    --restart unless-stopped \\
    -p 3000:3000 \\
    --env-file .env.production \\
    --health-cmd 'node -e \"require(\\\"http\\\").get(\\\"http://localhost:3000/health\\\", (r) => process.exit(r.statusCode === 200 ? 0 : 1))\"' \\
    --health-interval 30s \\
    --health-timeout 10s \\
    --health-start-period 30s \\
    --health-retries 3 \\
    --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 \\
    $LATEST_IMAGE

  # ── Nginx ──
  # SSL cert var mı kontrol et — yoksa HTTP-only config kullan
  CERT_EXISTS=\$(docker run --rm -v certbot_data:/etc/letsencrypt alpine sh -c 'test -f /etc/letsencrypt/live/api.stylescore.app/fullchain.pem && echo yes || echo no')
  if [ \"\$CERT_EXISTS\" = \"yes\" ]; then
    NGINX_CONF=nginx.conf
    echo 'Starting Nginx (SSL mode)...'
  else
    NGINX_CONF=nginx-initial.conf
    echo 'Starting Nginx (HTTP-only, no SSL certs yet)...'
  fi

  docker run -d \\
    --name stylescore-nginx \\
    --network \$NETWORK \\
    --restart unless-stopped \\
    -p 80:80 \\
    -p 443:443 \\
    -v \$(pwd)/\$NGINX_CONF:/etc/nginx/conf.d/default.conf:ro \\
    -v certbot_data:/etc/letsencrypt:ro \\
    -v certbot_webroot:/var/www/certbot:ro \\
    --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 \\
    nginx:alpine

  # ── Certbot ──
  echo 'Starting Certbot...'
  docker run -d \\
    --name stylescore-certbot \\
    --network \$NETWORK \\
    --restart unless-stopped \\
    -v certbot_data:/etc/letsencrypt \\
    -v certbot_webroot:/var/www/certbot \\
    --entrypoint sh \\
    certbot/certbot \\
    -c 'while :; do certbot renew; sleep 43200; done'

  # Cleanup old images
  docker image prune -f

  echo ''
  echo 'Container durumları:'
  docker ps --filter name=stylescore --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
"

# ── Health check ──────────────────────────────────────────
echo ""
echo "▶ Waiting for health check..."
sleep 10

VM_IP=$(gcloud compute instances describe "$VM_NAME" \
  --zone="$ZONE" \
  --format="value(networkInterfaces[0].accessConfigs[0].natIP)")

HTTP_STATUS=$(curl -sk -o /dev/null -w "%{http_code}" "http://$VM_IP:3000/health" 2>/dev/null || echo "000")

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ "$HTTP_STATUS" = "200" ]; then
  echo "  ✅ Deploy Successful!"
else
  echo "  ⚠  Deploy Complete (health check: $HTTP_STATUS)"
  echo "  Container log'larını kontrol et:"
  echo "    gcloud compute ssh $VM_NAME --zone=$ZONE -- 'docker logs stylescore-app --tail=50'"
fi
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Version:  $VERSION"
echo "  VM IP:    $VM_IP"
echo ""