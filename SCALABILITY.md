# Scalability Notes – TaskFlow API

## Current Architecture

```
Client (Browser)
    │
    ▼
Nginx (Static Frontend)
    │
    ▼
Node.js / Express API  ──►  PostgreSQL (Primary)
    │
    ▼
Redis (Cache / Sessions)
```

---

## Scaling Strategy

### 1. Horizontal Scaling (API Layer)

Node.js processes are single-threaded. To fully utilise multi-core servers,
run multiple instances behind a **load balancer**:

```
                   ┌── API Instance 1 ──┐
Client ──► Nginx ──┼── API Instance 2 ──┼──► PostgreSQL
                   └── API Instance 3 ──┘
```

With Docker / Kubernetes this is a one-line change:

```bash
docker-compose up --scale api=4
```

**Session concern**: JWT is stateless by design, so any instance can verify any
token — no sticky sessions required.

---

### 2. Database Scaling

| Concern         | Strategy                                                  |
|-----------------|-----------------------------------------------------------|
| Read traffic    | PostgreSQL **read replicas** (writes → primary, reads → replicas) |
| Connection pool | PgBouncer in front of Postgres to cap connections          |
| Vertical limit  | Migrate to **Citus** (distributed Postgres) or **Aurora**  |
| Caching         | Redis `GET/SET` for hot queries (user profile, task counts)|

**Redis caching example** (easy to add to controllers):
```js
const cached = await redis.get(`tasks:${userId}`);
if (cached) return res.json(JSON.parse(cached));
// … fetch from DB, then:
await redis.setex(`tasks:${userId}`, 300, JSON.stringify(result)); // 5-min TTL
```

Cache invalidation: delete the key on any write (create / update / delete).

---

### 3. Microservices (Future)

As the product grows, split by domain:

```
API Gateway (Kong / Nginx)
    ├── auth-service        (Node.js + Postgres users table)
    ├── tasks-service       (Node.js + Postgres tasks table)
    ├── notification-service (Node.js + Redis pub/sub + email)
    └── analytics-service   (Python + ClickHouse / BigQuery)
```

Each service:
- Owns its own database schema
- Communicates via REST or message queue (RabbitMQ / Kafka)
- Deployed and scaled independently

---

### 4. Message Queue / Async Work

For slow operations (email, notifications, reports), offload to a queue:

```
API ──► RabbitMQ/Kafka ──► Worker Service ──► Send email / Push
```

Libraries: `bull` (Redis-backed) or `amqplib` (RabbitMQ).

---

### 5. CDN & Static Assets

- Serve `frontend/` via **Cloudflare CDN** → zero origin load for static files
- API responses: cache public/common responses at CDN edge using
  `Cache-Control` headers

---

### 6. Observability

| Layer        | Tool                         |
|--------------|------------------------------|
| Logging      | `morgan` → ELK Stack / Loki  |
| Metrics      | Prometheus + Grafana          |
| Tracing      | OpenTelemetry + Jaeger        |
| Uptime       | Healthcheck endpoint `/health`|
| Error track  | Sentry                        |

---

### 7. Deployment Targets

| Option            | Notes                                     |
|-------------------|-------------------------------------------|
| Docker Compose    | Single server, included in this repo       |
| Kubernetes (k8s)  | Production multi-node; use `Deployment` + `HPA` |
| Railway / Render  | Zero-config PaaS for quick demos           |
| AWS ECS + RDS     | Managed containers + managed Postgres      |

---

### Estimated Capacity (single Node.js + Postgres on 2 vCPU)

| Load              | Expected behaviour                        |
|-------------------|-------------------------------------------|
| < 500 req/s       | Single instance handles comfortably        |
| 500–2 000 req/s   | Scale to 4 API instances + read replica    |
| > 2 000 req/s     | Kubernetes HPA + PgBouncer + Redis cache   |
| > 10 000 req/s    | Microservices split + message queue        |
