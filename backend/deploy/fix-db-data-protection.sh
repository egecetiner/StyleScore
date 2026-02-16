#!/bin/bash
set -euo pipefail

# ============================================================
# StyleScore — Cloud SQL Data Protection Fixes
# 3 sorunu tek seferde çözer:
#   1. No automated backup policy → Otomatik backup aktif
#   2. No point-in-time recovery → PITR aktif
#   3. Deletion protection not enabled → Silme koruması aktif
#
# Kullanım: ./fix-db-data-protection.sh
# ============================================================

export PROJECT_ID="${PROJECT_ID:-project-8ab02653-9295-4106-88a}"
export SQL_INSTANCE_NAME="${SQL_INSTANCE_NAME:-stylescore-db}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Cloud SQL Data Protection Fixes"
echo "  Instance: $SQL_INSTANCE_NAME"
echo "  Project:  $PROJECT_ID"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

gcloud config set project "$PROJECT_ID"

# ── 1. Automated Backup + Point-in-Time Recovery ─────────
# İkisi tek komutta çözülüyor
echo ""
echo "▶ [1/2] Enabling automated backups + point-in-time recovery..."
gcloud sql instances patch "$SQL_INSTANCE_NAME" \
  --backup-start-time=03:00 \
  --enable-point-in-time-recovery \
  --retained-backups-count=7 \
  --retained-transaction-log-days=7 \
  --quiet

echo "  ✅ Automated backups enabled (daily at 03:00 UTC, 7 retained)"
echo "  ✅ Point-in-time recovery enabled (7 days of transaction logs)"

# ── 2. Deletion Protection ───────────────────────────────
echo ""
echo "▶ [2/2] Enabling deletion protection..."
gcloud sql instances patch "$SQL_INSTANCE_NAME" \
  --deletion-protection \
  --quiet

echo "  ✅ Deletion protection enabled"

# ── Doğrulama ─────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ All 3 Data Protection Fixes Applied!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Doğrulama komutları:"
echo "    gcloud sql instances describe $SQL_INSTANCE_NAME --format='value(settings.backupConfiguration)'"
echo "    gcloud sql instances describe $SQL_INSTANCE_NAME --format='value(settings.deletionProtectionEnabled)'"
echo ""
