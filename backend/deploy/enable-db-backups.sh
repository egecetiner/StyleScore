#!/bin/bash
set -euo pipefail

# ============================================================
# StyleScore — Enable Cloud SQL Backups (Revert)
# Kullanım: ./enable-db-backups.sh
# ============================================================

export PROJECT_ID="${PROJECT_ID:-project-8ab02653-9295-4106-88a}"
export SQL_INSTANCE_NAME="${SQL_INSTANCE_NAME:-stylescore-db}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Enable Cloud SQL Backups"
echo "  Instance: $SQL_INSTANCE_NAME"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

gcloud config set project "$PROJECT_ID"

echo ""
echo "▶ Enabling automated backups + point-in-time recovery..."
gcloud sql instances patch "$SQL_INSTANCE_NAME" \
  --backup-start-time=03:00 \
  --enable-point-in-time-recovery \
  --retained-backups-count=7 \
  --retained-transaction-log-days=7 \
  --quiet

echo "  ✅ Automated backups enabled (daily at 03:00 UTC, 7 retained)"
echo "  ✅ Point-in-time recovery enabled (7 days of transaction logs)"
echo ""
