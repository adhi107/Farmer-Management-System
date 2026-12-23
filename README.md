# RythuConnect (రైతు కనెక్ట్) – Digital Agricultural Marketplace Ecosystem

> **రైతు నుండి నేరుగా ప్రజలకు** – *Directly from Farmers to People*

RythuConnect is an advanced digital agricultural marketplace ecosystem engineered to eliminate intermediaries and connect farmers across Andhra Pradesh directly with consumers, retail stores, supermarkets, and B2B bulk buyers.

Designed with a **mobile-first Play Store native feel**, RythuConnect empowers rural farmers with limited literacy through **Telugu voice assistance**, audio guidance, large tactile touch targets, transparent fair-price comparisons, and an immutable double-entry financial ledger.

---

## 🚀 Key Features

1. **Telugu & English Bilingual Experience**:
   - 100% dictionary coverage with dynamic runtime language switching.
   - Clean Unicode rendering using Google `Noto Sans Telugu`.
2. **Farmer Voice Assistant (రైతు వాయిస్ అసిస్టెంట్)**:
   - Web Speech API integration with Telugu & English speech recognition and speech synthesis audio feedback.
   - Intelligent intent extraction for listing produce (e.g., *"నాకు 200 కేజీల టమాటాలు అమ్మాలి"*), checking yard prices, and viewing orders.
3. **Atomic Concurrency-Safe Inventory Engine**:
   - MongoDB conditional `$gte` updates to eliminate race conditions and overselling.
   - Automated stock movement ledger.
4. **Transparent Fair-Price Engine & AMC Integration**:
   - Real-time benchmark comparisons against Andhra Pradesh Agricultural Market Yards (Guntur Mirchi Yard, Vijayawada Rythu Bazar, Kurnool Yard).
   - Net farmer bank credit calculator deducting a transparent 2% platform fee.
5. **Multi-Tenant SaaS Architecture**:
   - Dual-axis tenancy: Geographic hierarchy (*State -> District -> Mandal -> Village*) and independent business entities (*FPOs, Cooperatives, Supermarkets*).
   - Strict zero-trust JWT token claims verification preventing IDOR or cross-tenant leaks.
6. **Mobile Play Store Look & Feel**:
   - Sticky bottom navigation bar with quick shortcuts (*Market, Farmer Hub, Yard Rates, Orders, Admin*).
   - Responsive design tailored for low-end Android mobile devices and desktop control planes alike.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, Lucide Icons.
- **Backend**: Python 3.11+, FastAPI, Pydantic v2, Motor (Async MongoDB), Redis, WebSockets.
- **Database**: MongoDB 7.0/8.0 with compound and geospatial indexes.
- **Infrastructure**: Docker, Docker Compose, Nginx.

---

## 🏁 Quickstart

### 1. Run with Docker Compose (Recommended)

```bash
docker-compose up --build -d
```
- Frontend: `http://localhost:3000`
- FastAPI OpenAPI Docs: `http://localhost:8000/docs`

### 2. Run Locally

**Backend**:
```bash
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

**Frontend**:
```bash
cd frontend
npm install
npm run dev
```

To serve the frontend and API on port `8000`, run `npm run build` in `frontend` before starting the backend. Open [the local login page](http://127.0.0.1:8000/login).

### Local demo profiles

Start the backend so the database seed creates these profiles. Open the frontend at `/login` and use password `12345` for any account below.

| Profile | Username | Starting workspace |
| --- | --- | --- |
| Farmer | `farmer` | Farmer Hub |
| Wholesaler | `wholeseller` | B2B Wholesale |
| Super Admin | `superadmin` | Statewide administration |
| Customer | `customer` | Produce marketplace |
| District Collector | `collector` | Guntur district administration |
| Delivery Agent | `deliveryagent` | Delivery Fleet |

The seed runs in development, demo, and test environments. Repeated startups preserve existing user records.

### 3. Run Automated Tests

```bash
python -m pytest -o pythonpath=backend -v backend/tests/
```

