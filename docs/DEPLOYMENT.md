# RythuConnect – Production Cloud Deployment Guide

## 1. Quick Local & Staging Deployment with Docker Compose

From the project root:

```bash
# 1. Copy environment template
cp .env.example .env

# 2. Build and launch all multi-container services
docker-compose up --build -d

# 3. Check container logs
docker-compose logs -f
```

Accessible endpoints:
- **Web App / PWA**: `http://localhost:3000` (or `http://localhost:5173` via Vite dev)
- **FastAPI Core**: `http://localhost:8000/docs` (Swagger UI)
- **MongoDB**: `localhost:27017`
- **Redis Cache**: `localhost:6379`

---

## 2. Production Cloud Orchestration (AWS ECS / Azure AKS / GCP GKE)

1. **MongoDB Atlas / DocumentDB**:
   - Provision a MongoDB replica set with automated point-in-time snapshots.
   - Configure compound and geospatial 2dsphere indexes.
2. **Redis Cloud**:
   - High-availability cluster for distributed locks and rate limiting.
3. **SSL / Nginx**:
   - Route traffic through Cloudflare or AWS CloudFront with TLS 1.3 encryption.

