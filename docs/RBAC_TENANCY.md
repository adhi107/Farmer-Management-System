# RythuConnect – Role-Based Access Control (RBAC) & Multi-Tenant Security Matrix

## 1. Role Hierarchy

```
Super Admin (Platform-wide, all tenants)
 ├── Platform Admin / Finance Admin / Compliance Admin
 └── State Admin (e.g., Andhra Pradesh)
      └── District Admin (e.g., Guntur, Krishna, East Godavari)
           └── Mandal Admin
                └── Village Coordinator / RBK Coordinator
                     └── Market / AMC Yard Admin

Independent Business Roles:
 ├── FPO Admin & FPO Members
 ├── Farmers (Individual, Cooperative, Quality Certified)
 ├── Buyers (Consumer, Retailer, Supermarket, Wholesaler, Restaurant)
 └── Logistics (Transport Manager, Delivery Partner, Quality Inspector)
```

## 2. Granular Permissions Definition

| Permission Name | Description | Authorized Roles |
| :--- | :--- | :--- |
| `platform:super` | Full system bypass & cross-tenant control | Super Admin |
| `tenant:manage` | Create, activate, suspend tenants | Super Admin, State Admin |
| `user:verify_farmer` | Approve farmer land documents & badge | Mandal Admin, Village Coord, Super Admin |
| `product:create` | Publish fresh harvest listing | Farmer, FPO Admin |
| `product:update_stock`| Change quantity, toggle sold-out | Farmer, FPO Admin |
| `price:override` | Update farm gate price | Farmer (own produce only) |
| `order:create` | Reserve stock & checkout | Customer, Bulk Buyer, Business Buyer |
| `order:fulfill` | Mark produce packed, ready for transit | Farmer, Logistics Partner |
| `delivery:accept` | Claim delivery route & verify OTP | Delivery Partner |
| `ledger:view` | Inspect financial settlement statements | Farmer (own), Finance Admin, Super Admin |
| `market_price:input` | Submit AMC market prices | Market Admin, District Admin |

## 3. Tenant Isolation Principles

1. **Token Invariant**: The JWT token contains `sub` (User ID), `role`, `active_tenant_id`, and `scopes`.
2. **Never Trust Client Tenant ID**: Even if the payload contains `tenant_id`, the backend overrides it with the verified tenant context from JWT claims.
3. **Repository Defense**: Every repository call executes queries containing `{ "tenant_id": current_tenant_id }` unless the authenticated actor holds `platform:super`.
4. **Geographic Containment**: State/District/Mandal admins are scoped by geographic boundaries validated against the `locations` hierarchy.

