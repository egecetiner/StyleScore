# StyleScore GCP Deployment Runbook

## Faz Planı

| Faz | Maliyet | Kapasite | Ne var? |
|-----|---------|----------|---------|
| **Phase 1** (şimdi) | ~$10/ay | 100-200 kullanıcı | 1x e2-micro + Cloud SQL |
| **Phase 2** (kullanıcı gelince) | ~$87/ay | 1-2K kullanıcı | e2-medium + Memorystore + LB |
| **Phase 3** (5K+) | ~$200/ay | 5-7K kullanıcı | MIG auto-scale + db-g1-small |

---

## Ön Koşullar

- `gcloud` CLI kurulu: `gcloud auth login`
- Docker kurulu ve çalışıyor
- GCP projesi + billing aktif

---

## Phase 1: İlk Kurulum

### 1. Infrastructure (bir kez)

```bash
cd backend/deploy
./setup-infrastructure.sh
```

Cloud SQL oluşturur, IP'yi not et.

### 2. Env Dosyası

```bash
cp env.production.example .env.production
# .env.production'ı aç ve doldur:
# - DATABASE_URL → Cloud SQL private IP
# - Firebase, Sentry, PostHog, OneSignal anahtarları
# - JWT_SECRET üret: openssl rand -base64 48
```

### 3. VM Oluştur (bir kez)

```bash
./create-vm.sh
```

Static IP'yi not et → DNS ayarla: `api.stylescore.app → A → IP`

### 4. İlk Deploy

```bash
./deploy.sh
```

### 5. SSL Certificate (bir kez, DNS propagation sonrası)

> DNS propagation sonrasında çalıştır (15-60 dk)

```bash
gcloud compute ssh stylescore-vm --zone=europe-west1-b
cd /home/stylescore
# SSL setup
chmod +x setup-ssl.sh
./setup-ssl.sh api.stylescore.app admin@stylescore.app
# Full stack restart
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d
```

### 6. Monitoring & Alerting (bir kez)

```bash
cd backend/deploy
./setup-monitoring.sh egeecetiner@gmail.com
```

VM down, CPU >80%, disk >90% → email alert gönderir.
Health check cron her 5 dk /health kontrol eder → 3 fail = auto reboot.

---

## Sonraki Deploy'lar

```bash
cd backend/deploy
./deploy.sh         # latest ile
./deploy.sh v1.2.3  # belirli version
```

---

## Debug Komutları

```bash
# SSH
gcloud compute ssh stylescore-vm --zone=europe-west1-b

# Container logları
gcloud compute ssh stylescore-vm --zone=europe-west1-b -- \
  "docker logs stylescore-app --tail=100"

# Container durumları
gcloud compute ssh stylescore-vm --zone=europe-west1-b -- \
  "docker compose -f /home/stylescore/docker-compose.prod.yml ps"

# Cloud SQL bağlantı testi
gcloud sql connect stylescore-db --user=stylescore

# Redis (VM içinden)
gcloud compute ssh stylescore-vm --zone=europe-west1-b -- \
  "docker exec stylescore-redis redis-cli ping"

# Health check cron logları
gcloud compute ssh stylescore-vm --zone=europe-west1-b -- \
  "journalctl -t stylescore-health --no-pager -n 20"

# Monitoring alerts
gcloud alpha monitoring policies list --filter="displayName~StyleScore"
```

---

## Phase 2'ye Geçiş (kullanıcı gelince)

1. VM'i `e2-medium`'a resize et:
   ```bash
   gcloud compute instances stop stylescore-vm --zone=europe-west1-b
   gcloud compute instances set-machine-type stylescore-vm --machine-type=e2-medium --zone=europe-west1-b
   gcloud compute instances start stylescore-vm --zone=europe-west1-b
   ```
2. Memorystore Redis ekle (setup script'e eklenir)
3. MIG + Load Balancer'a geçiş (ayrı script'ler eklenir)
