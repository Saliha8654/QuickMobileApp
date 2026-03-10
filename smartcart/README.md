# SmartCart — Expo Go App

A fully functional React Native (Expo) POS app for the SmartCart backend.

---

## Project Structure

```
smartcart/
├── app/
│   ├── _layout.tsx              # Root layout (providers)
│   ├── payment.tsx              # Payment / checkout screen (modal)
│   ├── product/
│   │   └── [id].tsx             # Product detail screen
│   ├── admin/
│   │   ├── _layout.tsx          # Admin stack layout
│   │   ├── metrics.tsx          # Analytics dashboard
│   │   ├── products.tsx         # Product management (CRUD)
│   │   └── transactions.tsx     # Transaction history
│   └── (tabs)/
│       ├── _layout.tsx          # Tab bar
│       ├── index.tsx            # Product browse & search
│       ├── scan.tsx             # Camera scan / detection
│       ├── cart.tsx             # Shopping cart
│       └── admin.tsx            # Admin login / portal
├── components/
│   └── UI.tsx                   # Reusable UI components
├── hooks/
│   ├── useAuth.tsx              # Admin auth context
│   └── useCart.tsx              # Cart state context
├── services/
│   └── api.ts                   # All API calls + types
└── constants/
    └── theme.ts                 # Colors, shadows
```

---

## Quick Start

### 1. Install dependencies
```bash
cd smartcart
npm install
```

### 2. Set your server IP
Open `services/api.ts` and update line 4:
```ts
export const BASE_URL = 'http://YOUR_SERVER_IP:5000';
```
- **Android device**: Use your machine's LAN IP (e.g. `http://192.168.1.50:5000`)
- **iOS device**: Same LAN IP
- **Android emulator**: Use `http://10.0.2.2:5000`
- **Expo web**: `http://localhost:5000`

### 3. Start the app
```bash
npx expo start
```
Scan the QR code with **Expo Go** on your phone.

---

## Features

### 🛍️ Products Tab
- Browse all products in a 2-column grid
- Live search by name or barcode
- Add to cart with one tap
- Tap a product to see full details + weight verification

### 📷 Scan Tab
- Live camera with scan-frame overlay
- Tap the scan button → takes photo → sends to `/detect` endpoint
- Detection results shown in a modal with confidence scores
- Auto-scan mode (scans every 2.5 seconds)
- Add detected products directly to cart

### 🛒 Cart Tab
- View all cart items with images, quantities, prices
- Adjust quantity with +/− buttons
- Remove individual items or clear all
- Real-time total
- Proceeds to Payment screen

### 💳 Payment Screen (Modal)
- Order summary breakdown
- Cash or Card payment method selection
- Card payments use Stripe (requires server-side `STRIPE_SECRET_KEY`)
- Creates transaction record on server after successful payment
- Shows receipt with transaction ID

### 🔐 Admin Tab
- Sign up / Sign in to admin account
- Session persisted in memory
- Quick links to:
  - **Analytics** — KPI cards, sales bar chart (last 7 days), top products
  - **Products** — Full CRUD (add, edit, delete) with modal form
  - **Transactions** — Searchable, sortable list with detail modal

---

## API Endpoints Used

| Screen | Endpoints |
|--------|-----------|
| Products | `GET /products?q=` |
| Product Detail | `GET /products`, `POST /weight/verify` |
| Scan | `POST /detect` |
| Cart | `GET /cart`, `POST /cart`, `PATCH /cart/:id`, `DELETE /cart/:id`, `DELETE /cart` |
| Payment | `GET /payment/config`, `POST /payment/create-payment-intent`, `POST /payment/verify`, `POST /cart/checkout` |
| Admin Auth | `POST /admin/signup`, `POST /admin/login`, `POST /admin/logout` |
| Metrics | `GET /admin/metrics` |
| Admin Products | `GET /admin/products`, `POST /admin/products`, `PUT /admin/products/:id`, `DELETE /admin/products/:id` |
| Transactions | `GET /admin/transactions` |

---

## Environment Requirements

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your phone (Android / iOS)
- SmartCart Flask backend running and reachable

---

## Notes

- **Camera on Expo Go**: Works on physical devices only (not simulators)
- **Stripe card payments**: Requires `STRIPE_SECRET_KEY` + `STRIPE_PUBLISHABLE_KEY` on the server. Cash always works.
- **Weight verification**: Available on the product detail screen — enter measured weight and verify against expected value
- **Auto-scan**: Sends a photo every 2.5s to the `/detect` endpoint; disable when not needed to reduce server load
