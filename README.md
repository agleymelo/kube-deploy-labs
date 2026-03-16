# kube-deploy-lab 🚀

> Deploying a NestJS API + PostgreSQL on Kubernetes with health checks, persistent storage, and autoscaling.

![Kubernetes](https://img.shields.io/badge/Kubernetes-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)

---

## 📋 Overview

This project is a hands-on Kubernetes lab built as part of my DevOps learning journey at [Rocketseat](https://rocketseat.com.br). It demonstrates how to deploy a real-world stack — a **NestJS REST API** backed by **PostgreSQL** — entirely on Kubernetes, covering everything from secrets management to horizontal autoscaling.

The goal is not just to make it work, but to understand **why** each Kubernetes primitive exists and how they interact.

---

## 🏗️ Architecture

```
                        ┌─────────────────────────────────────┐
                        │         Kubernetes Cluster           │
                        │                                      │
          ┌─────────┐   │  ┌──────────────┐  ┌─────────────┐  │
          │  Client │──▶│  │  Namespace   │  │  Namespace  │  │
          └─────────┘   │  │     api      │  │     db      │  │
               │        │  │              │  │             │  │
          NodePort       │  │ ┌──────────┐ │  │ ┌─────────┐ │  │
          :30080         │  │ │   API    │ │  │ │Postgres │ │  │
               └────────▶│  │ │  Pods   │─┼──▶│ │  Pod   │ │  │
                        │  │ │ (x2~x5) │ │  │ │         │ │  │
                        │  │ └──────────┘ │  │ └─────────┘ │  │
                        │  │      ▲       │  │      │      │  │
                        │  │     HPA      │  │     PVC     │  │
                        │  │  (CPU-based) │  │  (storage)  │  │
                        │  └──────────────┘  └─────────────┘  │
                        └─────────────────────────────────────┘
```

**Key Kubernetes resources used:**

| Resource | Purpose |
|---|---|
| `Deployment` | Manages API and DB pods with desired state |
| `Service (NodePort)` | Exposes the API externally on port 30080 |
| `Service (ClusterIP)` | Internal DB communication between namespaces |
| `Secret` | Stores DB credentials securely |
| `PersistentVolume + PVC` | Ensures PostgreSQL data survives pod restarts |
| `HPA` | Scales API pods automatically based on CPU |

---

## 📁 Project Structure

```
kube-deploy-lab/
├── api/
│   ├── src/
│   │   ├── app.module.ts          # NestJS root module + TypeORM config
│   │   ├── app.controller.ts      # Routes: /, /status, /data
│   │   ├── data.entity.ts         # TypeORM entity for /data endpoints
│   │   └── health/
│   │       ├── health.controller.ts  # Routes: /healthz, /readyz
│   │       └── health.service.ts     # DB health check logic
│   ├── Dockerfile                 # Multi-stage build
│   └── docker-compose.yaml        # Local dev (optional)
│
├── k8s/
│   ├── deployment/
│   │   ├── application.yaml       # API Deployment
│   │   └── database.yaml          # PostgreSQL Deployment
│   ├── service/
│   │   ├── application.yaml       # API Service (NodePort :30080)
│   │   └── database.yaml          # DB Service (ClusterIP)
│   ├── secrets/
│   │   ├── application.yaml       # DB connection env vars for the API
│   │   └── database.yaml          # POSTGRES_USER, PASSWORD, DB
│   ├── pvc/
│   │   └── database.yaml          # PersistentVolumeClaim for Postgres
│   └── hpa/
│       └── application.yaml       # HPA: min 2, max 5 pods, 70% CPU
│
├── pv.yaml                        # PersistentVolume (hostPath for local)
└── kind.yaml                      # Kind cluster config
```

---

## 🛠️ Prerequisites

Make sure you have the following installed:

| Tool | Version | Install |
|---|---|---|
| Docker | 24+ | [docs.docker.com](https://docs.docker.com/get-docker/) |
| kubectl | latest | [kubernetes.io/docs](https://kubernetes.io/docs/tasks/tools/) |
| Kind | latest | [kind.sigs.k8s.io](https://kind.sigs.k8s.io/docs/user/quick-start/) |
| Node.js | 20+ | Only for local API dev |

---

## 🚀 Getting Started

### 1. Create the cluster

```bash
# With the provided Kind config (recommended)
kind create cluster --name kube-deploy-lab --config kind.yaml

# Or with defaults
kind create cluster --name kube-deploy-lab
```

### 2. Create namespaces

```bash
kubectl create namespace api
kubectl create namespace db
```

### 3. Apply storage

```bash
kubectl apply -f pv.yaml
kubectl apply -f k8s/pvc/database.yaml
```

### 4. Deploy PostgreSQL

```bash
kubectl apply -f k8s/secrets/database.yaml -n db
kubectl apply -f k8s/deployment/database.yaml -n db
kubectl apply -f k8s/service/database.yaml -n db

# Verify
kubectl get all -n db
```

### 5. Deploy the API

```bash
kubectl apply -f k8s/secrets/application.yaml -n api
kubectl apply -f k8s/deployment/application.yaml -n api
kubectl apply -f k8s/service/application.yaml -n api
kubectl apply -f k8s/hpa/application.yaml -n api

# Verify
kubectl get all -n api
kubectl get hpa -n api
```

### 6. Build and push your own image (optional)

```bash
cd api/
docker build -t <your-dockerhub-username>/kube-deploy-lab:latest .
docker push <your-dockerhub-username>/kube-deploy-lab:latest
```

> Update the image reference in `k8s/deployment/application.yaml` if using your own build.

---

## 🔌 API Endpoints

### Health Checks

| Method | Endpoint | Description | Used by |
|---|---|---|---|
| `GET` | `/healthz` | Liveness — is the process alive? | `livenessProbe` |
| `GET` | `/readyz` | Readiness — is the DB reachable? | `readinessProbe` |

> `/readyz` runs a `SELECT 1` against PostgreSQL. Returns `503` if the DB is down, which prevents Kubernetes from routing traffic to the pod.

### Application

| Method | Endpoint | Body | Description |
|---|---|---|---|
| `GET` | `/status` | — | Returns `{ "status": "Connection OK" }` if DB is up |
| `POST` | `/data` | `{ "content": "text" }` | Persists a new record to Postgres |
| `GET` | `/data` | — | Returns all records, ordered by `createdAt` desc |

### Testing the endpoints

```bash
# Replace <node-ip> with localhost (Kind) or $(minikube ip)

# Liveness
curl http://<node-ip>:30080/healthz

# Readiness
curl http://<node-ip>:30080/readyz

# DB status
curl http://<node-ip>:30080/status

# Create a record
curl -X POST http://<node-ip>:30080/data \
  -H "Content-Type: application/json" \
  -d '{ "content": "hello from kubernetes" }'

# List records
curl http://<node-ip>:30080/data
```

---

## 📈 Horizontal Pod Autoscaler (HPA)

The HPA watches CPU utilization and scales the API Deployment automatically:

```
min: 2 pods  ──────────────────────────  max: 5 pods
                   target: 70% CPU
```

### Simulating load to trigger scaling

```bash
# Generate traffic (requires hey: https://github.com/rakyll/hey)
hey -z 60s -c 50 http://<node-ip>:30080/status

# Watch the HPA react in real time
kubectl get hpa -n api -w

# Watch pods scale up/down
kubectl get pods -n api -w
```

> Make sure the **metrics-server** is installed in your cluster. With Kind, you may need to deploy it manually.

---

## 🔍 Observability & Debugging

```bash
# All resources per namespace
kubectl get all -n api
kubectl get all -n db

# Logs
kubectl logs -n api deploy/kube-labs-api
kubectl logs -n db deploy/kube-labs-db

# Resource usage
kubectl top pod -n api
kubectl top pod -n db

# Describe a resource (great for debugging probe failures)
kubectl describe pod <pod-name> -n api
kubectl describe svc kube-labs-db-svc -n db
```

**Common issues and what to check:**

| Symptom | Check |
|---|---|
| API pod in `CrashLoopBackOff` | `kubectl logs` — likely DB connection error |
| `/readyz` returning 503 | DB pod not ready yet — check `kubectl get pods -n db` |
| HPA stuck at 0/unknown | metrics-server not running |
| Data not persisting after pod restart | PVC not correctly bound — check `kubectl get pvc` |

---

## 💻 Local Development (Optional)

### Docker Compose

```bash
cd api/
docker compose up
```

### Node.js directly

```bash
cd api/
npm ci
npm run start:dev
```

> Ensure you have a local Postgres instance and environment variables set in a `.env` file matching the Kubernetes secrets.

---

## 🧠 Key Concepts Practiced

This project was built to understand the following Kubernetes concepts in practice:

- **Namespaces** — isolating API and DB workloads into separate logical environments
- **Deployments** — declarative pod management with desired state reconciliation
- **Services** — ClusterIP for internal communication, NodePort for external exposure
- **Secrets** — managing sensitive config without hardcoding credentials
- **PersistentVolumes + PVCs** — decoupling storage from pod lifecycle so data survives restarts
- **Liveness vs Readiness Probes** — teaching Kubernetes when to restart a pod vs when to stop routing traffic to it
- **HPA** — reacting to real load automatically rather than manual scaling
- **Multi-namespace networking** — connecting the API namespace to the DB namespace via Service DNS

---

## ⚠️ Known Limitations

This project is intentionally scoped for **local learning**, not production. Key differences from a production setup:

- **`synchronize: true` in TypeORM** — auto-creates tables in development. In production, use migrations (`typeorm migration:run`) and disable this flag.
- **NodePort exposure** — convenient for local testing, but in production you'd use an **Ingress controller** or a **LoadBalancer**.
- **hostPath PersistentVolume** — ties storage to a specific node. In production, use cloud-native volumes (EBS, GCP Persistent Disk, etc.).
- **No TLS** — all traffic is plain HTTP. A real setup would terminate TLS at the Ingress level.
- **Secrets as plain base64** — for production, consider **Sealed Secrets**, **External Secrets Operator**, or a secrets manager (AWS Secrets Manager, Vault).

---

## 📚 References

- [Kubernetes Official Docs](https://kubernetes.io/docs/home/)
- [Kind Quick Start](https://kind.sigs.k8s.io/docs/user/quick-start/)
- [NestJS Documentation](https://docs.nestjs.com/)
- [TypeORM Documentation](https://typeorm.io/)
- [Rocketseat](https://rocketseat.com.br)

---

## 👤 Author

Made by **Agleylson** as part of a DevOps learning journey.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/agleylson)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/agleymelo)