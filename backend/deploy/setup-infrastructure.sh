#!/bin/bash
set -euo pipefail

# ============================================================
# StyleScore GCP Infrastructure Setup — Phase 1
# Sadece Cloud SQL + Artifact Registry + Firewall
# Redis VM üzerinde Docker ile çalışır (Memorystore yok)
# Load Balancer yok (tek VM, direkt IP)
# ============================================================

# ── Konfigürasyon ──────────────────────────────────────────
export PROJECT_ID="${PROJECT_ID:-project-8ab02653-9295-4106-88a}"
export REGION="${REGION:-europe-west1}"
export ZONE="${ZONE:-europe-west1-b}"
export NETWORK="${NETWORK:-default}"

# Cloud SQL
export SQL_INSTANCE_NAME="stylescore-db"
export SQL_TIER="db-f1-micro"
export SQL_DB_NAME="stylescore"
export SQL_USER="stylescore"

# Artifact Registry
export AR_REPO_NAME="stylescore"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  StyleScore GCP — Phase 1 Setup"
echo "  Project: $PROJECT_ID"
echo "  Region:  $REGION"
echo "  Maliyet: ~\$10/ay (Cloud SQL only)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Proje ayarla ───────────────────────────────────────────
gcloud config set project "$PROJECT_ID"

# ── Gerekli API'leri etkinleştir ───────────────────────────
echo ""
echo "▶ Enabling required APIs..."
gcloud services enable \
  compute.googleapis.com \
  sqladmin.googleapis.com \
  artifactregistry.googleapis.com \
  servicenetworking.googleapis.com

# ── VPC Peering (Cloud SQL private IP için) ───────────────
echo ""
echo "▶ Setting up VPC peering for Cloud SQL private IP..."
gcloud compute addresses create google-managed-services-$NETWORK \
  --global \
  --purpose=VPC_PEERING \
  --prefix-length=16 \
  --network=$NETWORK \
  2>/dev/null || echo "  (VPC peering range already exists)"

gcloud services vpc-peerings connect \
  --service=servicenetworking.googleapis.com \
  --ranges=google-managed-services-$NETWORK \
  --network=$NETWORK \
  2>/dev/null || echo "  (VPC peering already connected)"

# ── Firewall Rules ────────────────────────────────────────
echo ""
echo "▶ Creating firewall rules..."

# HTTP/HTTPS direkt VM'e (LB yok)
gcloud compute firewall-rules create allow-web-stylescore \
  --network=$NETWORK \
  --action=allow \
  --direction=ingress \
  --source-ranges=0.0.0.0/0 \
  --target-tags=stylescore-backend \
  --rules=tcp:80,tcp:443,tcp:3000 \
  2>/dev/null || echo "  (allow-web rule already exists)"

# SSH
gcloud compute firewall-rules create allow-ssh-stylescore \
  --network=$NETWORK \
  --action=allow \
  --direction=ingress \
  --source-ranges=0.0.0.0/0 \
  --target-tags=stylescore-backend \
  --rules=tcp:22 \
  2>/dev/null || echo "  (allow-ssh rule already exists)"

# ── Artifact Registry ─────────────────────────────────────
echo ""
echo "▶ Creating Artifact Registry repository..."
gcloud artifacts repositories create $AR_REPO_NAME \
  --repository-format=docker \
  --location=$REGION \
  2>/dev/null || echo "  (Repository already exists)"

# ── Cloud SQL (PostgreSQL 16) ──────────────────────────────
echo ""
echo "▶ Creating Cloud SQL instance (5-10 dakika sürebilir)..."
if ! gcloud sql instances describe $SQL_INSTANCE_NAME &>/dev/null; then
  gcloud sql instances create $SQL_INSTANCE_NAME \
    --database-version=POSTGRES_16 \
    --tier=$SQL_TIER \
    --region=$REGION \
    --storage-type=SSD \
    --storage-size=10GB \
    --storage-auto-increase \
    --network=$NETWORK \
    --no-assign-ip \
    --availability-type=zonal

  echo "  Creating database..."
  gcloud sql databases create $SQL_DB_NAME --instance=$SQL_INSTANCE_NAME

  echo ""
  echo "  ⚠  '$SQL_USER' kullanıcısı için güçlü bir şifre girin:"
  read -rs SQL_PASSWORD
  gcloud sql users create $SQL_USER \
    --instance=$SQL_INSTANCE_NAME \
    --password="$SQL_PASSWORD"
else
  echo "  (Cloud SQL instance already exists)"
fi

# Cloud SQL private IP
SQL_PRIVATE_IP=$(gcloud sql instances describe $SQL_INSTANCE_NAME \
  --format="value(ipAddresses[0].ipAddress)" 2>/dev/null || echo "PENDING")

# ── Özet ──────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Phase 1 Infrastructure Ready!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Cloud SQL Private IP:  $SQL_PRIVATE_IP"
echo "  Artifact Registry:     $REGION-docker.pkg.dev/$PROJECT_ID/$AR_REPO_NAME"
echo ""
echo "  ▶ Sonraki adımlar:"
echo "    1. deploy/.env.production oluştur (env.production.example'dan)"
echo "    2. DATABASE_URL'i yukarıdaki IP ile doldur"
echo "    3. ./create-vm.sh çalıştır"
echo "    4. ./deploy.sh çalıştır"
echo ""
