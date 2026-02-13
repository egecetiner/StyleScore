#!/bin/bash
# ============================================================
# StyleScore VM Startup Script
# Container-Optimized OS üzerinde her boot'da çalışır.
# Docker auth + health check cron + auto-restart
# ============================================================

set -euo pipefail

echo "▶ StyleScore startup script starting..."

# Çalışma dizini
WORK_DIR="/home/stylescore"
mkdir -p "$WORK_DIR"

# Artifact Registry auth
docker-credential-gcr configure-docker --registries=europe-west1-docker.pkg.dev 2>/dev/null || true

# ── Health Check Auto-Restart Cron ────────────────────────
# Her 5 dakikada /health endpoint'ini kontrol et
# Başarısızsa container'ları restart et, 3 kez başarısız olursa VM reboot
echo "▶ Setting up health check cron..."

cat > /tmp/stylescore-healthcheck.sh << 'HEALTHEOF'
#!/bin/bash
FAIL_COUNT_FILE="/tmp/stylescore-healthcheck-fails"
MAX_FAILS=3

# Health check
if curl -sf --max-time 10 http://localhost:3000/health > /dev/null 2>&1; then
  # Başarılı - fail counter sıfırla
  echo 0 > "$FAIL_COUNT_FILE"
else
  # Başarısız - counter artır
  FAILS=$(cat "$FAIL_COUNT_FILE" 2>/dev/null || echo 0)
  FAILS=$((FAILS + 1))
  echo $FAILS > "$FAIL_COUNT_FILE"

  logger -t stylescore-health "Health check FAILED ($FAILS/$MAX_FAILS)"

  if [ $FAILS -ge $MAX_FAILS ]; then
    logger -t stylescore-health "Max failures reached, rebooting VM..."
    echo 0 > "$FAIL_COUNT_FILE"
    sudo reboot
  else
    # Container restart dene
    logger -t stylescore-health "Restarting containers..."
    cd /home/stylescore
    docker compose -f docker-compose.prod.yml restart app 2>/dev/null || true
  fi
fi
HEALTHEOF

chmod +x /tmp/stylescore-healthcheck.sh
cp /tmp/stylescore-healthcheck.sh /home/stylescore/healthcheck.sh

# Cron job ekle (her 5 dakika)
echo "*/5 * * * * /home/stylescore/healthcheck.sh" | crontab -

echo 0 > /tmp/stylescore-healthcheck-fails

# ── Docker compose başlat (eğer config varsa) ─────────────
if [ -f "$WORK_DIR/docker-compose.prod.yml" ]; then
  echo "▶ Starting containers..."
  cd "$WORK_DIR"
  docker compose -f docker-compose.prod.yml up -d
fi

echo "▶ Startup script completed."
