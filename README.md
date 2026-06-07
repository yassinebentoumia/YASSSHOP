# 🛍️ YASS-SHOP — Premium Digital Marketplace

A modern, premium digital products marketplace built with React, TypeScript, Tailwind CSS, Framer Motion, and Express.js backend.

**Owner:** Yassine Bentoumia

## 🚀 Production Deployment (Render)

1. Push to GitHub
2. Create Render account → New Web Service
3. Connect repo → Build command: `npm install && npm run build` → Start command: `npm start`
4. Done! Your site is live at `your-app.onrender.com`

All data is shared across all devices via JSON files in `/server/data/`.

## ✨ Features

### 🎨 Premium Design
- Dark theme with premium red/black/gray palette
- Glassmorphism, neon effects, animated backgrounds
- Fully responsive (mobile-first)
- Smooth Framer Motion animations

### 🛒 Shopping Experience
- Product catalog with categories & filters
- Product detail pages with ratings & reviews
- Shopping cart
- Multi-method checkout (D17, Flouci, Ooredoo, Bank, BTC, ETH, USDT, **Wallet Balance**)

### 💬 Real Staff Payment Room (Not AI!)
- **20-minute countdown** private chat room
- **Real staff members** (not bots) respond to clients
- Customers upload payment screenshots
- Staff workflow: **Verify → Send Code via Email → Close Room**
- **Only staff can close** the room
- Real-time messaging with auto-refresh

### 💰 Wallet & Balance System
- Top-up balance via any payment method
- Pay instantly using wallet balance (no staff room needed)
- Full transaction history

### 👤 User Dashboard
- Orders list with status
- Active payment rooms
- Wallet balance & transactions
- Profile info

### 🛡️ Staff Panel
- View all active rooms with unread indicators
- Chat with customers in real-time
- Verify payments, deliver codes, credit balance
- Close/cancel transactions
- Performance metrics

### 🔐 Admin Panel
- Overview with revenue & order stats
- **Add new products** with custom photos, prices, categories
- Edit & delete products
- Manage users, orders, staff

### ⚡ Fast Delivery (not instant)
Every order is manually verified by staff for security.

## 🚀 Demo Credentials

| Role  | Email                    | Password  |
|-------|--------------------------|-----------|
| Admin | admin@yass-shop.com      | admin123  |
| Staff | staff@yass-shop.com      | staff123  |
| User  | demo@yass-shop.com       | demo123   |

## 🛠️ Tech Stack

- **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Framer Motion** (animations)
- **React Router v7** (routing)
- **Lucide React** (icons)
- **React Hot Toast** (notifications)
- **LocalStorage** (file-like JSON storage)
- **Vite** + `vite-plugin-singlefile` (single HTML output)

## 📦 Installation

```bash
npm install
npm run dev       # development
npm run build     # production build → dist/index.html
```

## 💾 Data Storage

All data is persisted in `localStorage` as JSON (users, products, orders, rooms, messages, transactions, notifications, sessions). Clear browser storage to reset.

## 🔄 Payment Room Flow

```
Customer chooses payment method
         ↓
20-min private room opens
         ↓
Customer sends payment screenshot
         ↓
Staff verifies payment
         ↓
Staff sends code via email (or credits balance)
         ↓
Staff closes room ← ONLY STAFF CAN CLOSE
```

## 📱 Pages

- `/` — Home (hero, features, trending, FAQ)
- `/products` — Catalog with filters
- `/products/:id` — Product detail
- `/cart` — Shopping cart
- `/checkout` — Payment method selection
- `/auth` — Sign in / Sign up
- `/dashboard` — User dashboard
- `/wallet` — Balance & transactions
- `/room/:id` — Live payment room
- `/staff` — Staff dashboard
- `/admin` — Admin panel
- `/about` — About YASS-SHOP
- `/contact` — Contact form
