# 🛍️ YASS-SHOP — Premium Digital Marketplace

**Owner:** Yassine Bentoumia

## ✨ Features

- 🎨 Premium dark theme (black/red/gray with glassmorphism & neon)
- 🛒 Full shopping flow: browse → cart → checkout
- 💬 **Real staff payment rooms** (not AI!) with 20-min countdown
- 💰 Wallet balance system (top-up & pay with balance)
- 📧 Email verification on registration
- 🔔 Push notifications for all events
- 🛡️ Staff panel & Admin panel
- 📸 Product photos (generated SVG cards)
- 🔄 **Real-time sync across all devices** via API backend
- 📱 Fully responsive mobile-first design

## 🚀 Deployment on Render

### Step 1: Push to GitHub
```
git init
git add .
git commit -m "YASS-SHOP v1"
git remote add origin https://github.com/your-username/yass-shop.git
git push -u origin main
```

### Step 2: Create Render Web Service
1. Go to [render.com](https://render.com) → **New Web Service**
2. Connect your GitHub repo
3. Configure:
   - **Name:** `yass-shop`
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `node server.cjs`
4. Click **Create Web Service**

### Step 3: Done!
Your shop is live at `https://yass-shop.onrender.com`

> **Note:** Render free tier has a 50-second cold start. The server uses JSON file storage — data persists on paid plans.

## 🧪 Demo Credentials

| Role  | Email                    | Password  |
|-------|--------------------------|-----------|
| Admin | admin@yass-shop.com      | admin123  |
| Staff | staff@yass-shop.com      | staff123  |
| User  | demo@yass-shop.com       | demo123   |

## 💻 Local Development

```bash
npm install        # install dependencies
npm run dev        # start Vite dev server (frontend only)
npm run build      # build frontend to dist/
node server.cjs     # start backend server on port 3000
```

For full-stack dev, run both `npm run dev` and `node server.cjs` in separate terminals.

## 🔄 How Cross-Device Sync Works

1. **Server** (`server.js`): Node.js HTTP server with JSON file storage
2. **Client** (`AppContext`): Polls server every 2 seconds
3. **On mutation**: Data saved to localStorage + pushed to server
4. **On poll**: Server data pulled and merged into localStorage
5. **Result**: Phone → Server ← PC (real-time sync)

## 📁 Project Structure

```
/
├── server.cjs          # Node.js backend (API + static files)
├── data/               # JSON file storage (auto-created)
├── src/
│   ├── components/     # Reusable UI components
│   ├── context/        # React state management
│   ├── data/           # Seed data
│   ├── pages/          # Page components
│   └── utils/          # API client, currency, storage
├── dist/               # Built frontend (generated)
├── package.json
└── README.md
```

## 📱 Pages

| Route | Page | Access |
|-------|------|--------|
| `/` | Home (hero, products, FAQ) | Public |
| `/products` | Product catalog | Public |
| `/products/:id` | Product detail | Public |
| `/cart` | Shopping cart | User |
| `/checkout` | Payment method selection | User |
| `/auth` | Sign in / Sign up / Verify email | Public |
| `/dashboard` | User dashboard | User |
| `/wallet` | Balance & transactions | User |
| `/room/:id` | Live payment room chat | User + Staff |
| `/staff` | Staff panel | Staff |
| `/admin` | Admin panel | Admin |
| `/about` | About page | Public |
| `/contact` | Contact form | Public |

## 🔐 Payment Room Flow

```
Customer picks payment method → 20-min room opens with staff
    → Customer sends payment screenshot (or balance auto-deducted)
    → Staff verifies payment
    → Staff sends code via email
    → Staff closes room (only staff can close)
```
