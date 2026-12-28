# SplitEasy

Shared expense ledger built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **MongoDB Atlas (Mongoose)**. Create private groups, log shared bills in exact integer paise, edit or delete groups and expenses, and see the minimum payments needed so every balance adds up to zero.

## Live Links

- **Frontend (Vercel):** https://splitease-mohammed-yaseen.vercel.app
- **Backend Health (Render):** https://splitease-mohammedyaseen.onrender.com/api/health
- **GitHub Repository:** https://github.com/yaseen-3615/splitease-MohammedYaseen

> **Note on Render Free Plan Sleep Behavior:** The backend runs on Render's free tier, which sleeps after periods of inactivity. The first request after an idle period may take approximately **30–60 seconds** to wake up. This is expected hosting behavior and not an application error.

## Features

- **Authentication:** Email/password registration and login (`bcryptjs` work factor `12`), Google Sign-In (Google Identity Services ID-token flow), JWT session restoration via `GET /api/auth/me`, and account editing/deletion (`PUT` / `DELETE /api/auth/me`).
- **Private Groups:** Create, rename (`PUT /api/groups/:groupId`), delete (`DELETE /api/groups/:groupId`), join by invite code, regenerate invite codes, remove members (admin-only), and leave groups.
- **Expenses & Balances:** Create, list, edit, and delete group-scoped expenses using exact integer **paise** (`amountPaise`) arithmetic. Former members with historical expenses stay preserved in summaries and settlements while losing group access.
- **Settle Up:** Server-calculated minimum-transfer payment list (`<= members - 1` transfers) with clear `"X pays Y ₹Z.ZZ"` instructions and an `"All settled! Everyone is even."` state.
- **Profile Customization:** 10 flat SVG preset avatars and local device photo upload (center-cropped and resized to `256×256` JPEG in `localStorage`).
- **UI & Accessibility:** Flat warm earthy palette (`#663B2B`, `#C96F43`, `#D9A044`, `#FFF4E3`, `#E8D2B5`), DM Sans typography, concentric border radii (`16px` card / `8px` inner controls), custom `404` page, per-page meta titles/descriptions, responsive mobile layout, and `axe-core` verified accessibility.

## Technology Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router DOM 7, Lucide React
- **Backend:** Node.js (`>= 20`), Express 5, Mongoose 9, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, `helmet`, `cors`
- **Database:** MongoDB Atlas (TLS)
- **Quality & Security:** Oxlint, Node built-in test runner (`node:test`), Playwright, `@axe-core/playwright`

## Architecture & Directory Structure

```text
├── public/
│   ├── brand/                     # SplitEasy SVGs (logo, light, dark, icon)
│   └── favicon*, apple-touch-*    # Multi-res ICO & PNG favicons
├── src/
│   ├── components/                # SidebarLayout, Footer, BalanceView, ExpenseForm, ExpenseList, SummaryCards, ui/*
│   ├── context/                   # AuthContext, ExpenseContext
│   ├── hooks/                     # useAuth, useExpenses, useDocumentMeta
│   ├── pages/                     # LoginPage, RegisterPage, GroupsPage, GroupDetailPage, SettingsPage, NotFoundPage
│   ├── services/                  # api.js, authService.js, groupService.js, expenseService.js
│   └── utils/                     # calculations.js, avatarPresets.js, profileStorage.js
├── server/
│   ├── config/                    # env.js (strict startup validation), database.js
│   ├── controllers/               # authController, groupController, expenseController
│   ├── middleware/                # authMiddleware, groupMiddleware, rateLimitMiddleware, errorMiddleware
│   ├── models/                    # User, Group, Expense (+ isolated LegacyExpense/Person)
│   ├── routes/                    # authRoutes, groupRoutes, expenseRoutes
│   ├── tests/settlements.test.mjs # Pure settlement engine unit tests
│   ├── utils/                     # calculations.js, token.js, logger.js
│   └── server.js
├── render.yaml                    # Render backend blueprint
├── vercel.json                    # Vercel SPA + security headers config
├── DEPLOYMENT.md                  # Cloud deployment & rollback runbook
└── SECURITY.md                    # Auth, CORS, secrets, and hardening policy
```

## Prerequisites

- Node.js `>= 20`
- npm `>= 10`
- MongoDB Atlas cluster (SRV URI)

## Local Setup

```powershell
# 1. Install frontend and backend dependencies
npm install
npm --prefix server install

# 2. Configure environment variables
Copy-Item .env.example .env
Copy-Item server\.env.example server\.env
```

### Environment Variables

#### Backend (`server/.env`)
| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Local port (default `5000`; Render injects automatically) |
| `NODE_ENV` | Yes | `development` or `production` |
| `MONGODB_URI` (or `MONGO_URI`) | Yes | MongoDB Atlas SRV connection string |
| `JWT_SECRET` | Yes | Random secret (`>= 32` characters in production) |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) |
| `CLIENT_ORIGIN` (or `CLIENT_URL`) | Prod | Allowed CORS origin(s), comma-separated, no trailing slash |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID for Sign in with Google |

#### Frontend (`.env`)
| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes (prod) | Backend REST base URL (e.g. `http://localhost:5000/api`) |
| `VITE_GOOGLE_CLIENT_ID` | Optional | Same Google OAuth 2.0 Web Client ID as backend |

## Running Locally

```powershell
# Start Express API (http://localhost:5000)
npm --prefix server run dev

# Start Vite dev server (http://localhost:5173)
npm run dev
```

## Settlement Algorithm

All monetary calculations live in `server/utils/calculations.js` and run purely in integer **paise** (`1 INR = 100 paise`):

1. Compute each member's net balance: `balancePaise = paidPaise - sharePaise`.
2. Verify conservation: the sum of all member balances must equal `0`.
3. Repeatedly match the largest debtor with the largest creditor (tie-breaking deterministically by `userId`).
4. Emit a transfer for `min(debt, credit)`, update both balances, and stop when all balances reach `0`.
5. Guarantee at most `members - 1` transfers and zero payments smaller than `1` paisa.

## REST API Overview

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MongoDB readiness (`200` / `503`) |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register local account |
| `POST` | `/api/auth/login` | Public (rate-limited) | Sign in & receive JWT |
| `POST` | `/api/auth/google` | Public (rate-limited) | Verify Google ID token & sign in |
| `GET` / `PUT` / `DELETE` | `/api/auth/me` | Bearer JWT | Read, edit, or delete current account |
| `GET` / `POST` | `/api/groups` | Bearer JWT | List or create groups |
| `POST` | `/api/groups/join` | Bearer JWT | Join group with invite code |
| `GET` / `PUT` / `DELETE` | `/api/groups/:groupId` | Member / Admin | View, rename, or delete group |
| `POST` | `/api/groups/:groupId/invite-code/regenerate` | Admin | Rotate invite code |
| `DELETE` | `/api/groups/:groupId/members/:userId` | Admin | Remove active member |
| `POST` | `/api/groups/:groupId/leave` | Member | Leave group |
| `GET` / `POST` | `/api/groups/:groupId/expenses` | Member | List or create expenses |
| `GET` / `PUT` / `DELETE` | `/api/groups/:groupId/expenses/:expenseId` | Member / Creator / Admin | View, edit, or delete expense |
| `GET` | `/api/groups/:groupId/summary` | Member | Total spent, contributions, shares, balances |
| `GET` | `/api/groups/:groupId/settlements` | Member | Summary + recommended minimum transfers |

## Testing & Verification Commands

```powershell
# Pure settlement engine unit tests (10 tests incl. all 4 mandatory Week 4 scenarios)
npm --prefix server test

# Frontend lint & production build
npm run lint
npm run build

# Dependency vulnerability audits
npm audit --omit=dev
npm --prefix server audit --omit=dev
```

## Security

Never commit `.env`, `server/.env`, JWT secrets, or MongoDB URIs. JWT tokens are stored in `sessionStorage` only (never `localStorage`), source maps are disabled in production builds, CORS enforces an explicit allowlist, and MongoDB operators (`$` / `.`) are stripped from incoming payloads. See [SECURITY.md](./SECURITY.md) and [DEPLOYMENT.md](./DEPLOYMENT.md).

## Screenshots

### Authentication & Groups
![Sign In](docs/screenshots/login.png)
![My Groups Dashboard](docs/screenshots/group-dashboard.png)
![Create Group Modal](docs/screenshots/create-group-modal.png)

### Group Workspace, Expenses & Settlements
![Group Overview](docs/screenshots/group-overview.png)
![Expenses](docs/screenshots/expenses.png)
![Summary and Settlements](docs/screenshots/settlements.png)

### Owner Controls & Settings
![Owner Management Panel](docs/screenshots/owner-panel.png)
![Settings](docs/screenshots/settings.png)
