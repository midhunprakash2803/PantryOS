# PantryOS — Smart Pantry & Stock Manager

A full-stack household inventory, batch-expiry, and grocery budget management application built with **React**, **Vite**, **Express**, and **MongoDB** (Mongoose).

PantryOS tracks stock across storage locations using **FEFO (First-Expired, First-Out)** batch consumption, weighted batch cost valuation, automated restock queues, expiry waste logging, and per-user MongoDB persistence.

---

## Features

- **Authentication & Per-User Data Isolation**
  - Email/password registration and login backed by `scrypt` password hashing and HS256 JWT tokens (`server/utils/jwt.js`).
  - Optional 11-item starter pantry seeding on account creation, plus a one-click **Demo User** login (`demo@pantryos.app` / `Demo@1234`).
  - User-configurable monthly grocery budget and display currency (`USD`, `INR`, `EUR`, `GBP`).

- **Overview Dashboard**
  - Live KPI cards: Inventory Valuation, Monthly Spend vs. Budget, Restock Queue, and Expiry Watch.
  - 7-day Purchase vs. FEFO Consumption bar chart and Category Valuation SVG donut chart.
  - Urgent Expiry Action and Priority Restock feeds.

- **FEFO Batch-Tracked Inventory**
  - Switch between **Card Grid** and **Table** views.
  - Search by item name, store, or notes; filter by category (`Kitchen`, `Toiletries`, `Medicines`, `Other`), storage location (`Pantry`, `Fridge`, `Freezer`, `Medicine Cabinet`), low stock, or expiring soon; sort by category, name, expiry, quantity, value, or recent updates.
  - Bulk selection actions (consume 1 each, add to shopping list, delete selected) and CSV inventory export.
  - Slide-over **Item Inspector Drawer** to edit item settings, inspect active/depleted batches in FEFO order, discard expired batches as waste, and view per-item transaction logs.

- **Store-Grouped Shopping List**
  - Auto-populates with items at or below `minThreshold` plus items manually toggled into the cart.
  - Grouped by preferred `storeTag` with suggested restock quantities, estimated trip cost, **Copy List** to clipboard, and one-click bulk checkout.

- **Expiry Alerts, Ledger & Analytics**
  - Dedicated view for expired batches (with **Discard Waste** logging), items expiring within 7 days, and low/out-of-stock items.
  - Lifetime purchase, consumption, and waste summaries, category/location valuation breakdowns, and a filterable `StockTransaction` audit ledger with CSV export.

- **Clean SaaS UI + Dark/Light Mode**
  - Responsive sidebar workspace with persisted Dark/Light mode toggle (`localStorage` + `prefers-color-scheme` fallback) and live MongoDB health indicator.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, custom CSS design system (`client/src/index.css`)
- **Backend:** Node.js, Express 4, Mongoose 9, `dotenv`, `cors`
- **Database:** MongoDB / MongoDB Atlas (`User`, `PantryItem`, `StockBatch`, `StockTransaction`)

---

## Project Structure

```text
Pantry-stock-manager/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js          # Proxies /api to http://localhost:5000
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── services/
│       │   └── pantryApi.js
│       ├── utils/
│       │   └── formatters.js
│       └── components/
│           ├── AuthPage.jsx
│           ├── DashboardSection.jsx
│           ├── PantrySection.jsx
│           ├── ShoppingSection.jsx
│           ├── AlertsSection.jsx
│           ├── AnalyticsSection.jsx
│           ├── SettingsSection.jsx
│           ├── AddItemModal.jsx
│           ├── RestockModal.jsx
│           ├── ItemDrawer.jsx
│           └── Icons.jsx
└── server/
    ├── index.js
    ├── package.json
    ├── config/
    │   └── db.js
    ├── middleware/
    │   └── authMiddleware.js
    ├── models/
    │   ├── User.js
    │   ├── pantryItem.js
    │   ├── StockBatch.js
    │   └── StockTransaction.js
    ├── controllers/
    │   ├── authController.js
    │   └── pantryController.js
    ├── routes/
    │   ├── authRoutes.js
    │   └── pantryRoutes.js
    └── utils/
        ├── jwt.js
        └── seedPantry.js
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **MongoDB** (local instance or a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### 1. Configure Environment Variables

Create `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/pantry_stock_db?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_secret
```

*(For local MongoDB, use `MONGO_URI=mongodb://127.0.0.1:27017/pantry_stock_db`.)*

### 2. Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Run the Application

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

Open **http://localhost:5173/** in your browser. You can create a new account or click **Continue as Demo User** (`demo@pantryos.app` / `Demo@1234`).

### Production Build (Client)

```bash
cd client
npm run build
npm run preview
```

---

## API Overview

### Health & Auth
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & MongoDB connection status |
| `POST` | `/api/health/reconnect` | Public | Reload `.env` and retry MongoDB connection |
| `POST` | `/api/auth/register` | Public | Register user (optionally seeds starter pantry) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Bearer | Get current user profile |
| `PATCH` | `/api/auth/profile` | Bearer | Update display name, monthly budget, currency |

### Inventory, Batches & Ledger (`/api/items`, Bearer auth required)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/items` | List items with search, category, location, low-stock, expiring & sort filters |
| `POST` | `/api/items` | Create item (and initial `StockBatch` + `PURCHASE` log if `initialQty > 0`) |
| `PATCH` | `/api/items/:id` | Update item metadata and thresholds |
| `DELETE` | `/api/items/:id` | Delete item and cascade-remove batches & transactions |
| `POST` | `/api/items/:id/consume` | Consume stock using FEFO batch ordering |
| `POST` | `/api/items/:id/restock` | Add a restock batch and recalculate weighted `averageUnitCost` |
| `PATCH` | `/api/items/:id/cart` | Toggle `inCart` status |
| `GET` | `/api/items/:id/batches` | List batches for an item |
| `POST` | `/api/items/:id/batches/:batchId/discard` | Discard an active/expired batch and log `WASTE_EXPIRED` |
| `GET` | `/api/items/:id/transactions` | List transaction history for an item |
| `GET` | `/api/items/shopping-list` | Items below `minThreshold` or marked `inCart` |
| `GET` | `/api/items/analytics` | Valuation, category/location breakdowns, expiry alerts & 7-day flow |
| `GET` | `/api/items/transactions` | Global user transaction ledger |
| `POST` | `/api/items/bulk` | Bulk `consume`, `cart_add`, `cart_remove`, `restock_suggested`, or `delete` |
| `POST` | `/api/items/seed` | Populate sample starter items when pantry is empty |
