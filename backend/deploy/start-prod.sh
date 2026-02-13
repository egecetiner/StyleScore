#!/bin/bash
set -e

# Load env variables (for project ID etc if needed)
# But we pass env file to container

NETWORK="stylescore-net"
APP_IMAGE="europe-west1-docker.pkg.dev/project-8ab02653-9295-4106-88a/stylescore/backend:latest"
export DOCKER_CONFIG="/home/stylescore/docker-config"

echo "▶ Pulling latest app image..."
docker pull $APP_IMAGE

echo "▶ Stopping old containers..."
docker rm -f stylescore-nginx stylescore-redis stylescore-app stylescore-certbot 2>/dev/null || true

echo "▶ Creating network..."
docker network create $NETWORK 2>/dev/null || true

echo "▶ Starting Redis..."
docker run -d \
  --name stylescore-redis \
  --network $NETWORK \
  --network-alias redis \
  --restart unless-stopped \
  -v stylescore_redis_data:/data \
  redis:7-alpine \
  redis-server --appendonly yes --maxmemory 128mb --maxmemory-policy allkeys-lru

echo "▶ Starting App..."
# Wait for Redis
sleep 5

docker run -d \
  --name stylescore-app \
  --network $NETWORK \
  --network-alias app \
  --restart unless-stopped \
  -p 3000:3000 \
  --env-file .env.production \
  $APP_IMAGE

echo "▶ Starting Nginx..."
docker run -d \
  --name stylescore-nginx \
  --network $NETWORK \
  --restart unless-stopped \
  -p 80:80 -p 443:443 \
  -v $(pwd)/nginx.conf:/etc/nginx/conf.d/default.conf:ro \
  -v stylescore_certbot_data:/etc/letsencrypt \
  -v stylescore_certbot_webroot:/var/www/certbot:ro \
  nginx:alpine

echo "✅ Containers started!"
docker ps
