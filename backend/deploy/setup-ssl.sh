#!/bin/bash
set -euo pipefail

# ============================================================
# StyleScore — SSL Certificate Setup (Let's Encrypt)
# VM üzerinde ilk kez çalıştırılır.
# ============================================================

DOMAIN="${1:-api.stylescore.app}"
EMAIL="${2:-admin@stylescore.app}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  SSL Certificate Setup"
echo "  Domain: $DOMAIN"
echo "  Email:  $EMAIL"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Geçici nginx (HTTP-only, ACME challenge için) ─────────
echo ""
echo "▶ Starting temporary nginx for ACME challenge..."

# Geçici nginx config (sadece HTTP)
cat > /tmp/nginx-temp.conf << 'TEMPCONF'
server {
    listen 80;
    server_name _;
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    location / {
        return 200 'OK';
    }
}
TEMPCONF

# Geçici nginx başlat
docker run -d --name nginx-temp \
  -p 80:80 \
  -v /tmp/nginx-temp.conf:/etc/nginx/conf.d/default.conf:ro \
  -v certbot_webroot:/var/www/certbot \
  nginx:alpine

# ── Certbot ile certificate al ────────────────────────────
echo ""
echo "▶ Requesting SSL certificate..."
docker run --rm \
  -v certbot_data:/etc/letsencrypt \
  -v certbot_webroot:/var/www/certbot \
  certbot/certbot certonly \
    --webroot \
    --webroot-path=/var/www/certbot \
    --email "$EMAIL" \
    --agree-tos \
    --no-eff-email \
    -d "$DOMAIN"

# ── Geçici nginx durdur ──────────────────────────────────
echo ""
echo "▶ Stopping temporary nginx..."
docker stop nginx-temp && docker rm nginx-temp

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ SSL Certificate Ready!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Şimdi docker-compose ile tam stack başlatabilirsin:"
echo "    docker compose -f docker-compose.prod.yml up -d"
echo ""
