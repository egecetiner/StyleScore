#!/bin/bash
set -euo pipefail

# ============================================================
# StyleScore — Phase 1: Tek VM Oluşturma
# e2-small (2 vCPU, 2GB RAM), Container-Optimized OS
# Redis Docker container olarak VM üzerinde çalışır
# ============================================================

export PROJECT_ID="${PROJECT_ID:-project-8ab02653-9295-4106-88a}"
export REGION="${REGION:-europe-west1}"
export ZONE="${ZONE:-europe-west1-b}"

VM_NAME="${1:-stylescore-vm}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Creating VM: $VM_NAME"
echo "  Machine: e2-small (2 vCPU, 2GB RAM)"
echo "  Zone: $ZONE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Static external IP (ücretsiz, VM'e atanınca) ──────────
echo ""
echo "▶ Reserving static IP..."
gcloud compute addresses create stylescore-ip \
  --region=$REGION \
  2>/dev/null || echo "  (IP already reserved)"

STATIC_IP=$(gcloud compute addresses describe stylescore-ip \
  --region=$REGION \
  --format="value(address)" 2>/dev/null || echo "PENDING")

# ── VM oluştur ────────────────────────────────────────────
echo ""
echo "▶ Creating VM..."
gcloud compute instances create "$VM_NAME" \
  --project="$PROJECT_ID" \
  --zone="$ZONE" \
  --machine-type=e2-small \
  --tags=stylescore-backend \
  --image-family=cos-stable \
  --image-project=cos-cloud \
  --boot-disk-size=20GB \
  --boot-disk-type=pd-standard \
  --scopes=cloud-platform \
  --address="$STATIC_IP" \
  --metadata-from-file=startup-script=startup.sh

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ VM Created!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  VM:        $VM_NAME"
echo "  Static IP: $STATIC_IP"
echo "  Zone:      $ZONE"
echo ""
echo "  ▶ SSH ile bağlan:"
echo "    gcloud compute ssh $VM_NAME --zone=$ZONE"
echo ""
echo "  ▶ DNS ayarı yap:"
echo "    api.stylescore.app → A record → $STATIC_IP"
echo ""
