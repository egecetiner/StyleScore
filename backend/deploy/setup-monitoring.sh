#!/bin/bash
set -euo pipefail

# ============================================================
# StyleScore — Google Cloud Monitoring & Alerting Setup
# VM down olunca email ile bildirim gönderir.
# Ücretsiz tier dahilinde.
# ============================================================

export PROJECT_ID="${PROJECT_ID:-project-8ab02653-9295-4106-88a}"
export REGION="${REGION:-europe-west1}"
export ZONE="${ZONE:-europe-west1-b}"
VM_NAME="${VM_NAME:-stylescore-vm}"
ALERT_EMAIL="${1:-egeecetiner@gmail.com}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Monitoring & Alerting Setup"
echo "  VM:    $VM_NAME"
echo "  Email: $ALERT_EMAIL"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── Enable Monitoring API ─────────────────────────────────
echo ""
echo "▶ Enabling Monitoring API..."
gcloud services enable monitoring.googleapis.com

# ── Guest Attributes ──────────────────────────────────────
echo ""
echo "▶ Enabling guest attributes on VM..."
gcloud compute instances add-metadata "$VM_NAME" \
  --zone="$ZONE" \
  --metadata=enable-guest-attributes=TRUE \
  2>/dev/null || echo "  (already set)"

# ── Notification Channel (Email) ──────────────────────────
echo ""
echo "▶ Creating email notification channel..."

CHANNEL_ID=$(gcloud alpha monitoring channels list \
  --filter="type='email' AND labels.email_address='$ALERT_EMAIL'" \
  --format="value(name)" 2>/dev/null | head -1)

if [ -z "$CHANNEL_ID" ]; then
  CHANNEL_ID=$(gcloud alpha monitoring channels create \
    --type=email \
    --display-name="StyleScore Admin" \
    --channel-labels=email_address="$ALERT_EMAIL" \
    --format="value(name)" 2>/dev/null)
  echo "  Created channel: $CHANNEL_ID"
else
  echo "  Channel already exists: $CHANNEL_ID"
fi

# ── Alert Policy: VM Down ─────────────────────────────────
echo ""
echo "▶ Creating uptime check alert..."

cat > /tmp/stylescore-vm-alert.json << ALERTEOF
{
  "displayName": "StyleScore VM Down",
  "combiner": "OR",
  "conditions": [
    {
      "displayName": "VM Instance Uptime",
      "conditionAbsent": {
        "filter": "resource.type = \"gce_instance\" AND resource.labels.instance_id = \"$VM_NAME\" AND metric.type = \"compute.googleapis.com/instance/uptime\"",
        "duration": "300s",
        "aggregations": [
          {
            "alignmentPeriod": "300s",
            "perSeriesAligner": "ALIGN_MEAN"
          }
        ]
      }
    }
  ],
  "notificationChannels": ["$CHANNEL_ID"],
  "alertStrategy": {
    "autoClose": "604800s"
  }
}
ALERTEOF

# Check if alert already exists
EXISTING_ALERT=$(gcloud alpha monitoring policies list \
  --filter="displayName='StyleScore VM Down'" \
  --format="value(name)" 2>/dev/null | head -1)

if [ -z "$EXISTING_ALERT" ]; then
  gcloud alpha monitoring policies create \
    --policy-from-file=/tmp/stylescore-vm-alert.json
  echo "  ✅ VM Down alert created"
else
  echo "  Alert already exists"
fi

# ── Alert Policy: High CPU ────────────────────────────────
echo ""
echo "▶ Creating high CPU alert..."

cat > /tmp/stylescore-cpu-alert.json << ALERTEOF
{
  "displayName": "StyleScore High CPU (>80%)",
  "combiner": "OR",
  "conditions": [
    {
      "displayName": "CPU Utilization > 80%",
      "conditionThreshold": {
        "filter": "resource.type = \"gce_instance\" AND resource.labels.instance_id = \"$VM_NAME\" AND metric.type = \"compute.googleapis.com/instance/cpu/utilization\"",
        "comparison": "COMPARISON_GT",
        "thresholdValue": 0.8,
        "duration": "300s",
        "aggregations": [
          {
            "alignmentPeriod": "300s",
            "perSeriesAligner": "ALIGN_MEAN"
          }
        ]
      }
    }
  ],
  "notificationChannels": ["$CHANNEL_ID"],
  "alertStrategy": {
    "autoClose": "604800s"
  }
}
ALERTEOF

EXISTING_CPU_ALERT=$(gcloud alpha monitoring policies list \
  --filter="displayName='StyleScore High CPU (>80%)'" \
  --format="value(name)" 2>/dev/null | head -1)

if [ -z "$EXISTING_CPU_ALERT" ]; then
  gcloud alpha monitoring policies create \
    --policy-from-file=/tmp/stylescore-cpu-alert.json
  echo "  ✅ High CPU alert created"
else
  echo "  Alert already exists"
fi

# ── Alert Policy: Disk >90% ──────────────────────────────
echo ""
echo "▶ Creating disk usage alert..."

cat > /tmp/stylescore-disk-alert.json << ALERTEOF
{
  "displayName": "StyleScore Disk Usage >90%",
  "combiner": "OR",
  "conditions": [
    {
      "displayName": "Disk Utilization > 90%",
      "conditionThreshold": {
        "filter": "resource.type = \"gce_instance\" AND resource.labels.instance_id = \"$VM_NAME\" AND metric.type = \"compute.googleapis.com/instance/disk/write_bytes_count\"",
        "comparison": "COMPARISON_GT",
        "thresholdValue": 17179869184,
        "duration": "300s",
        "aggregations": [
          {
            "alignmentPeriod": "300s",
            "perSeriesAligner": "ALIGN_RATE"
          }
        ]
      }
    }
  ],
  "notificationChannels": ["$CHANNEL_ID"],
  "alertStrategy": {
    "autoClose": "604800s"
  }
}
ALERTEOF

EXISTING_DISK_ALERT=$(gcloud alpha monitoring policies list \
  --filter="displayName='StyleScore Disk Usage >90%'" \
  --format="value(name)" 2>/dev/null | head -1)

if [ -z "$EXISTING_DISK_ALERT" ]; then
  gcloud alpha monitoring policies create \
    --policy-from-file=/tmp/stylescore-disk-alert.json
  echo "  ✅ Disk usage alert created"
else
  echo "  Alert already exists"
fi

# ── Temizlik ──────────────────────────────────────────────
rm -f /tmp/stylescore-vm-alert.json /tmp/stylescore-cpu-alert.json /tmp/stylescore-disk-alert.json

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Monitoring Setup Complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Alerts:"
echo "    📧 VM Down → $ALERT_EMAIL"
echo "    📧 CPU > 80% → $ALERT_EMAIL"
echo "    📧 Disk > 90% → $ALERT_EMAIL"
echo ""
echo "  Dashboard:"
echo "    https://console.cloud.google.com/monitoring?project=$PROJECT_ID"
echo ""
