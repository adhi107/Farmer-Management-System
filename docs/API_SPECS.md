# RythuConnect – API Specifications (OpenAPI v3 / v1 REST)

Base Path: `/api/v1`

## 1. Authentication (`/api/v1/auth`)

### `POST /auth/register`
- **Description**: Self-registration for Farmers, Consumers, Retailers, Wholesalers, or Delivery Partners.
- **Request Body**:
  ```json
  {
    "phone": "+919876543210",
    "password": "SecurePassword@123",
    "full_name": "వెంకటేశ్వర్లు",
    "role": "FARMER",
    "preferred_language": "te",
    "district": "Guntur"
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "access_token": "<jwt>",
    "refresh_token": "<jwt>",
    "token_type": "bearer",
    "user_id": "...",
    "role": "FARMER",
    "tenant_id": "tenant_guntur"
  }
  ```

### `POST /auth/login`
- **Description**: Credential authentication with JWT issuance.

---

## 2. Produce & Real-Time Stock Listings (`/api/v1/products`)

### `GET /products/`
- **Query Params**: `category`, `district`, `search`, `limit`, `skip`
- **Response**: Array of produce listings with available, reserved, and sold quantities.

### `POST /products/`
- **Headers**: `Authorization: Bearer <token>` (Role: FARMER, FPO_ADMIN, SUPER_ADMIN)
- **Features**: Generates initial stock ledger and broadcasts WebSocket `product.created` event.

---

## 3. Atomic Inventory Engine (`/api/v1/inventory`)

### `POST /inventory/reserve`
- **Payload**: `{"product_id": "...", "quantity": 50}`
- **Concurrency Guard**: Atomic conditional decrement (`$inc: {available_quantity: -qty, reserved_quantity: +qty}` with `$gte`). Emits `INSUFFICIENT_STOCK` error on oversell attempts.

---

## 4. Orders & Settlements (`/api/v1/orders`)

### `POST /orders/checkout`
- **Features**: Multi-item checkout, atomic stock dedication, transparent 2% platform fee calculation, double-entry farmer settlement ledger entries.
- **Payload**:
  ```json
  {
    "items": [{"product_id": "...", "quantity": 25}],
    "delivery_type": "DELIVERY",
    "payment_method": "UPI"
  }
  ```

---

## 5. Fair-Price Engine (`/api/v1/prices`)

### `POST /prices/compare`
- **Features**: Real-time benchmarks from Guntur Mirchi Yard, Vijayawada Rythu Bazar, and Kurnool AMC with estimated net farmer bank payout.

---

## 6. Voice AI Assistant (`/api/v1/voice`)

### `POST /voice/parse`
- **Payload**: `{"transcript": "నాకు 200 కేజీల టమాటాలు అమ్మాలి", "language": "te"}`
- **Response**: Extracted intent (`SELL_PRODUCE`), commodity (`Tomato`), quantity (`200`), Telugu confirmation message, and action URL (`/farmer/add-product`).

