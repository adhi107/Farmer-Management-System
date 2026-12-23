# RythuConnect (రైతు కనెక్ట్) – System Architecture Document

## 1. Executive Summary & Vision

**RythuConnect** is an advanced digital agricultural marketplace ecosystem designed to eliminate intermediaries and directly connect farmers across Andhra Pradesh (and India) with retail buyers, supermarkets, restaurant chains, and bulk institutional buyers.

- **Primary Language**: Telugu (రైతు భాష) & English with audio/visual-first UI.
- **Form Factor**: Mobile-first PWA with Play Store/App Store native feel, adaptive desktop enterprise control planes.
- **Core Philosophy**: Zero-intermediary transparency, atomic inventory reservation, double-entry financial ledger, multi-level geographic and organizational tenancy, and robust voice-assisted interaction for rural literacy empowerment.

---

## 2. High-Level System Architecture

```mermaid
graph TD
    UserClient[Mobile App / PWA / Web Client] -->|HTTPS / WSS| Nginx[Nginx Reverse Proxy & SSL Termination]
    Nginx -->|API Requests| FastAPI[FastAPI Modular Monolith Core]
    Nginx -->|Static Assets| FrontendSPA[Vite React PWA Bundle]
    
    FastAPI -->|Tenant & Auth Middleware| SecurityLayer[JWT + RBAC + Tenant Isolation Guard]
    SecurityLayer --> Modules[Business Modules: Auth, Farmers, Products, Inventory, Orders, Ledger]
    
    Modules -->|Atomic Updates & Transactions| MongoDB[(MongoDB 7.0 Cluster)]
    Modules -->|Cache, Pub/Sub, Queues| Redis[(Redis 7.0 In-Memory Store)]
    
    FastAPI -->|WebSocket Gateway| RealtimeBus[Real-Time Engine: Stock updates, Order tracking, Notifications]
    Redis -->|Pub/Sub Relay| RealtimeBus
    RealtimeBus -->|Push Events| UserClient
```

---

## 3. Technology Stack Justification

| Layer | Technology | Justification |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite | Blazing fast HMR, deterministic type safety, minimal footprint on low-end Android mobile devices. |
| **Styling & UI** | Tailwind CSS, Lucide Icons, Canvas/Web Speech | Mobile-app native gestures, bottom sheets, large tactile touch targets (>=48px), green agricultural aesthetic. |
| **State & Cache**| Zustand & TanStack Query v5 | Lightweight predictable state without boilerplate; aggressive background revalidation & offline cache. |
| **I18n** | i18next & Custom Bilingual Engine | Dynamic runtime switching between English and Telugu (రైతు కనెక్ట్) with 100% dictionary coverage. |
| **Backend** | Python 3.11+, FastAPI, Pydantic v2 | High-throughput asynchronous async/await event loop, strict schema validation, OpenAPI auto-docs. |
| **Database** | MongoDB 7.0 + Motor | Document flexibility for crop specifications, geo-indexing (2dsphere), ACID multi-document transactions. |
| **Caching & Bus**| Redis 7.0 | Distributed locking (`redlock`), session blacklist, rate limiting, and WebSocket horizontal pub/sub. |
| **Container** | Docker & Docker Compose | Uniform staging & production builds with Nginx reverse proxy. |

---

## 4. Multi-Tenant & Administrative Hierarchy

RythuConnect features a dual-axis tenancy architecture:
1. **Geographic Hierarchy**:
   `National (India) -> State (Andhra Pradesh) -> District (e.g., Guntur, Krishna) -> Mandal -> Village / Rythu Bharosa Kendram (RBK) -> Agricultural Market Yard (AMC)`.
2. **Business / Organizational Tenants**:
   `Farmer Producer Organizations (FPOs), Farmer Cooperatives, Supermarket Chains, Wholesale Buyers, Transport Hubs`.

Every query and write operation is guarded by tenant context extracted strictly from cryptographically verified JWT tokens, preventing IDOR or cross-tenant leaks.

