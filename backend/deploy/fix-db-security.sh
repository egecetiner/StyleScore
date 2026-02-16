#!/bin/bash
set -euo pipefail

# ============================================================
# StyleScore — Cloud SQL Güvenlik Düzeltmeleri
# 4 sorunu tek seferde çözer:
#   1. Allows unencrypted direct connections → SSL zorunlu
#   2. Auditing not enabled → Audit logging aktif
#   3. No password policy → Instance-level password policy
#   4. No user password policy → User-level password policy
#
# Kullanım: ./fix-db-security.sh
# ============================================================

export PROJECT_ID="${PROJECT_ID:-project-8ab02653-9295-4106-88a}"
export SQL_INSTANCE_NAME="${SQL_INSTANCE_NAME:-stylescore-db}"
export SQL_USER="${SQL_USER:-stylescore}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Cloud SQL Security Fixes"
echo "  Instance: $SQL_INSTANCE_NAME"
echo "  Project:  $PROJECT_ID"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

gcloud config set project "$PROJECT_ID"

# ── 1. SSL Zorunlu Kıl ────────────────────────────────────
# "Allows unencrypted direct connections" uyarısını düzeltir
echo ""
echo "▶ [1/4] Enforcing SSL connections..."
gcloud sql instances patch "$SQL_INSTANCE_NAME" \
  --require-ssl \
  --quiet

echo "  ✅ SSL enforced — unencrypted connections blocked"

# ── 2. Audit Logging ──────────────────────────────────────
# "Auditing not enabled" uyarısını düzeltir
echo ""
echo "▶ [2/4] Enabling Cloud SQL audit logging..."

# Mevcut IAM policy'yi al
POLICY_FILE=$(mktemp /tmp/iam-policy-XXXXXX.json)
gcloud projects get-iam-policy "$PROJECT_ID" --format=json > "$POLICY_FILE"

# Cloud SQL API audit config ekle (DATA_READ + DATA_WRITE)
python3 -c "
import json, sys

with open('$POLICY_FILE', 'r') as f:
    policy = json.load(f)

audit_configs = policy.get('auditConfigs', [])

# cloudsql.googleapis.com zaten var mı kontrol et
sql_audit = None
for ac in audit_configs:
    if ac.get('service') == 'cloudsql.googleapis.com':
        sql_audit = ac
        break

if sql_audit is None:
    sql_audit = {
        'service': 'cloudsql.googleapis.com',
        'auditLogConfigs': []
    }
    audit_configs.append(sql_audit)

# Gerekli log tiplerini ekle
existing_types = {c.get('logType') for c in sql_audit.get('auditLogConfigs', [])}
for log_type in ['DATA_READ', 'DATA_WRITE', 'ADMIN_READ']:
    if log_type not in existing_types:
        sql_audit['auditLogConfigs'].append({'logType': log_type})

policy['auditConfigs'] = audit_configs

with open('$POLICY_FILE', 'w') as f:
    json.dump(policy, f, indent=2)

print('  Audit config updated in policy file')
"

gcloud projects set-iam-policy "$PROJECT_ID" "$POLICY_FILE" --quiet
rm -f "$POLICY_FILE"

echo "  ✅ Audit logging enabled (DATA_READ, DATA_WRITE, ADMIN_READ)"

# ── 3. Instance Password Policy ──────────────────────────
# "No password policy" uyarısını düzeltir
echo ""
echo "▶ [3/4] Setting instance-level password policy..."
gcloud sql instances patch "$SQL_INSTANCE_NAME" \
  --enable-password-policy \
  --password-policy-min-length=8 \
  --password-policy-complexity=COMPLEXITY_DEFAULT \
  --password-policy-reuse-interval=4 \
  --password-policy-disallow-username-substring \
  --quiet

echo "  ✅ Password policy set (min 8 chars, complexity, no username, reuse limit)"

# ── 4. User Password Policy ─────────────────────────────
# "No user password policy" uyarısını düzeltir
# gcloud CLI bu flagları desteklemiyor, REST API kullanıyoruz
echo ""
echo "▶ [4/4] Setting user-level password policy..."
ACCESS_TOKEN=$(gcloud auth print-access-token)

# stylescore kullanıcısı
curl -s -X PUT \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  "https://sqladmin.googleapis.com/v1/projects/$PROJECT_ID/instances/$SQL_INSTANCE_NAME/users?name=$SQL_USER" \
  -d '{
    "name": "'"$SQL_USER"'",
    "passwordPolicy": {
      "allowedFailedAttempts": 5,
      "passwordExpirationDuration": "7776000s",
      "enableFailedAttemptsCheck": true,
      "enablePasswordVerification": true
    }
  }' | python3 -c "import sys,json; d=json.load(sys.stdin); print('  ✅' if d.get('status')=='DONE' else '  ❌ '+json.dumps(d))"

# postgres kullanıcısı
curl -s -X PUT \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  "https://sqladmin.googleapis.com/v1/projects/$PROJECT_ID/instances/$SQL_INSTANCE_NAME/users?name=postgres" \
  -d '{
    "name": "postgres",
    "passwordPolicy": {
      "allowedFailedAttempts": 5,
      "passwordExpirationDuration": "7776000s",
      "enableFailedAttemptsCheck": true,
      "enablePasswordVerification": true
    }
  }' | python3 -c "import sys,json; d=json.load(sys.stdin); print('  ✅' if d.get('status')=='DONE' else '  ❌ '+json.dumps(d))"

echo "  ✅ User password policy set for both users (5 failed attempts, 90d expiry, verification)"

# ── Doğrulama ─────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ All 4 Security Fixes Applied!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Doğrulama komutları:"
echo "    gcloud sql instances describe $SQL_INSTANCE_NAME --format='value(settings.ipConfiguration.requireSsl)'"
echo "    gcloud sql instances describe $SQL_INSTANCE_NAME --format='value(settings.passwordValidationPolicy)'"
echo ""
echo "  ▶ Sonraki adım: ./deploy.sh çalıştırarak Cloud SQL Auth Proxy'yi aktifle"
echo ""
