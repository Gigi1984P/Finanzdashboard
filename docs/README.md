# Finanzdashboard — Projektdokumentation

**Erstellt:** 20.12.2026  
**Technologie:** Next.js 16 + React + TypeScript + Tailwind CSS v4 + PostgreSQL + Vercel  
**Autor:** Hermes Agent (Hermes Desktop)

---

## Inhaltsverzeichnis

1. [Projektübersicht](#1-projektübersicht)
2. [Technologie-Stack](#2-technologie-stack)
3. [Projektstruktur](#3-projektstruktur)
4. [Datenbank-Schema](#4-datenbank-schema)
5. [Features & Routen](#5-features--routen)
6. [API-Endpunkte](#6-api-endpunkte)
7. [Authentifizierung](#7-authentifizierung)
8. [Dashboard-Funktionen](#8-dashboard-funktionen)
9. [Deployment & Umgebungsvariablen](#9-deployment--umgebungsvariablen)
10. [Zukunftsausblick / Roadmap](#10-zukunftsausblick)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Projektübersicht

Das Finanzdashboard ist eine Next.js-Anwendung mit App Router, die Einnahmen, Ausgaben und Profit über mehrere Quellen aggregiert. Es integriert **Stripe** (multi-account), **Shopify** (via OAuth2) und **Revolut** (via CSV-Upload), bietet Chart.js-Visualisierungen, Budget-Ziele mit Fortschrittsbalken, System-Health-Monitoring und ein Admin-Panel für die Verwaltung von Integrationen.

---

## 2. Technologie-Stack

| Layer | Technologie |
|-------|-------------|
| Framework | Next.js 16 (App Router) |
| Sprache | TypeScript |
| UI | React 19, Shadcn/ui, Tailwind CSS v4 |
| Charts | Chart.js + react-chartjs-2 |
| Tabellen | Tabulator (auf `/expenses`) |
| Backend | Next.js API Routes (Serverless) |
| Datenbank | PostgreSQL 17 (Remote, Hetzner) |
| Auth | JWT (bcryptjs + jsonwebtoken) |
| Deployment | Vercel |
| Secrets | 1Password Vault `hermes_01` |
| CI | GitHub Actions (manuell via `git push`) |

---

## 3. Projektstruktur

```
/opt/data/projekte/Finanzdashboard/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes (REST)
│   │   ├── auth/
│   │   │   ├── login/route.ts    # POST /api/auth/login
│   │   │   ├── register/route.ts # POST /api/auth/register
│   │   │   └── me/route.ts      # GET /api/auth/me
│   │   ├── admin/
│   │   │   ├── users/route.ts    # GET/PATCH /api/admin/users
│   │   │   ├── users/[id]/route.ts
│   │   │   └── stripe-accounts/route.ts
│   │   │       └── [id]/route.ts
│   │   ├── alerts/route.ts       # GET /api/alerts
│   │   ├── budgets/route.ts      # GET/POST/DELETE /api/budgets
│   │   ├── dashboard/route.ts    # GET /api/dashboard
│   │   ├── expenses/
│   │   │   ├── route.ts          # GET/POST /api/expenses
│   │   │   ├── [id]/route.ts     # DELETE /api/expenses/:id
│   │   │   └── category/route.ts # GET /api/expenses/category
│   │   ├── export/route.ts       # GET /api/export?format=csv
│   │   ├── health/
│   │   │   ├── route.ts          # GET /api/health
│   │   │   └── system/route.ts   # GET /api/health/system
│   │   ├── profit/
│   │   │   ├── route.ts          # GET /api/profit
│   │   │   ├── chart/route.ts    # GET /api/profit/chart
│   │   │   └── month-detail/route.ts # GET /api/profit/month-detail?month=YYYY-MM
│   │   ├── revolut/route.ts      # GET/POST /api/revolut
│   │   ├── shopify/
│   │   │   ├── auth/route.ts     # GET /api/shopify/auth?shop=...
│   │   │   ├── callback/route.ts # GET /api/shopify/callback
│   │   │   ├── shops/route.ts    # GET/DELETE /api/shopify/shops
│   │   │   └── sync/route.ts     # POST /api/shopify/sync
│   │   ├── stripe/
│   │   │   ├── route.ts          # GET/POST /api/stripe
│   │   │   └── chart/route.ts    # GET /api/stripe/chart
│   │   ├── sync/route.ts         # GET /api/sync (Cron)
│   │   ├── transactions/route.ts # GET /api/transactions
│   │   └── upload/route.ts       # POST /api/upload
│   ├── (pages)/
│   │   ├── page.tsx              # Dashboard (Root)
│   │   ├── login/page.tsx        # Login/Register
│   │   ├── transactions/page.tsx # Transaktionstabelle
│   │   ├── expenses/page.tsx     # Tabulator-Ausgaben
│   │   ├── revolut/page.tsx      # Revolut CSV Upload
│   │   ├── budget/page.tsx       # Budget & Ziele
│   │   ├── calendar/page.tsx     # Kalender (Platzhalter)
│   │   └── admin/
│   │       ├── page.tsx          # Benutzerverwaltung
│   │       ├── integrations/page.tsx # Stripe + Shopify CRUD
│   │       └── layout.tsx        # Admin-Auth-Guard
│   ├── layout.tsx                # Root-Layout mit AuthLayout
│   └── globals.css               # Tailwind + Dark Theme
├── components/
│   ├── ui/                       # Shadcn/ui Komponenten
│   │   ├── button.tsx, card.tsx, input.tsx, label.tsx
│   │   ├── badge.tsx, select.tsx, progress.tsx
│   └── sidebar.tsx               # Navigation
│   └── auth-layout.tsx           # Auth-Guard + Layout
├── lib/
│   ├── db.ts                     # pg.Pool Verbindung
│   ├── auth.ts                   # JWT + bcrypt Funktionen
│   ├── stripe.ts                 # Multi-Account Stripe Logic
│   └── utils.ts                  # cn() Tailwind Merge
├── scripts/
│   ├── db-setup.cjs              # Initiale DB-Setup
│   ├── db-dashboard.cjs          # expenses + alerts
│   ├── db-shopify.cjs            # shopify_ Tabellen
│   └── setup-budgets.cjs         # budgets + revolut_transactions
├── docs/                         # Diese Dokumentation
├── next.config.mjs               # Next.js Config + Redirects
├── tsconfig.json                 # TypeScript Config
├── tailwind.config.ts            # Tailwind v4 Config
└── vercel.json                   # Cron Job: 0 3 * * * → /api/sync
```

---

## 4. Datenbank-Schema

### 4.1 Tabelle `users`
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name VARCHAR(255),
  role VARCHAR(50) DEFAULT 'user',  -- 'user' | 'admin'
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 4.2 Tabelle `stripe_accounts`
```sql
CREATE TABLE stripe_accounts (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  secret_key TEXT,
  mode VARCHAR(20) DEFAULT 'test',   -- 'test' | 'live'
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 4.3 Tabelle `stripe_payments`
```sql
CREATE TABLE stripe_payments (
  id SERIAL PRIMARY KEY,
  account_id INTEGER REFERENCES stripe_accounts(id),
  stripe_charge_id VARCHAR(255),
  amount INTEGER,                    -- in Cent
  currency VARCHAR(10) DEFAULT 'eur',
  status VARCHAR(50),
  paid BOOLEAN DEFAULT false,
  created_at TIMESTAMP
);
```

### 4.4 Tabelle `expenses`
```sql
CREATE TABLE expenses (
  id SERIAL PRIMARY KEY,
  account_name VARCHAR(255) DEFAULT 'allgemein',
  description TEXT,
  amount INTEGER,                    -- in Cent
  category VARCHAR(50) DEFAULT 'sonstiges',
  date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 4.5 Tabelle `shopify_shops`
```sql
CREATE TABLE shopify_shops (
  id SERIAL PRIMARY KEY,
  shop_domain VARCHAR(255) UNIQUE NOT NULL,
  access_token TEXT,
  scope TEXT,
  shop_name VARCHAR(255),
  user_id INTEGER,
  connected_at TIMESTAMP DEFAULT NOW()
);
```

### 4.6 Tabelle `shopify_orders`
```sql
CREATE TABLE shopify_orders (
  id SERIAL PRIMARY KEY,
  shop_domain VARCHAR(255),
  order_id BIGINT,
  total_price NUMERIC(12,2),
  currency VARCHAR(10),
  financial_status VARCHAR(50),
  customer_email VARCHAR(255),
  created_at TIMESTAMP
);
```

### 4.7 Tabelle `alerts`
```sql
CREATE TABLE alerts (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50),
  message TEXT,
  threshold INTEGER,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 4.8 Tabelle `budgets`
```sql
CREATE TABLE budgets (
  id SERIAL PRIMARY KEY,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  revenue_goal INTEGER DEFAULT 0,     -- in Cent
  expense_limit INTEGER DEFAULT 0,    -- in Cent
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(month, year)
);
```

### 4.9 Tabelle `revolut_transactions`
```sql
CREATE TABLE revolut_transactions (
  id SERIAL PRIMARY KEY,
  completed_at DATE,
  description TEXT,
  amount NUMERIC(12,2),
  fee NUMERIC(12,2) DEFAULT 0,
  currency VARCHAR(10) DEFAULT 'EUR',
  state TEXT,
  balance NUMERIC(12,2),
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 5. Features & Routen

### 5.1 Öffentliche Seiten
| Route | Beschreibung |
|-------|-------------|
| `/login` | Login/Register mit JWT |

### 5.2 Geschützte Seiten (JWT)
| Route | Beschreibung |
|-------|-------------|
| `/` | Dashboard mit Tabs: Übersicht, Einnahmen, Ausgaben, Transaktionen, Alerts |
| `/transactions` | Stripe-Transaktionen (paginiert) |
| `/expenses` | Tabulator-Tabelle mit Upload, Filter, Sort, Export |
| `/revolut` | Revolut CSV Upload + Transaktionsliste |
| `/budget` | Budget-Ziele mit Fortschrittsbalken |
| `/calendar` | Kalender-Platzhalter |
| `/admin` | Benutzerverwaltung (nur Admin) |
| `/admin/integrations` | Stripe Accounts CRUD + Shopify OAuth |

### 5.3 Dashboard-Tabs
| Tab | Inhalt |
|-----|--------|
| **Übersicht** | 5 KPI Cards (Revenue, Expenses, Profit, MRR, Transaktionen), Profit-Trend mit YoVergleich, verbundene Konten |
| **Einnahmen** | Stacked Bar (Stripe vs Shopify), Pie Chart, Account-Cards |
| **Ausgaben** | Neuer Eintrag-Formular, Bar Chart, Doughnut nach Kategorie |
| **Transaktionen** | Stripe-Charges Tabelle |
| **Alerts** | Aktive Alerts mit Badges |

---

## 6. API-Endpunkte

### 6.1 Auth
```
POST /api/auth/register    → { email, password, name }
POST /api/auth/login       → { email, password } ← { token }
GET  /api/auth/me          → Authorization: Bearer <token>
```

### 6.2 Stripe
```
GET  /api/stripe           → { accounts: [...], total: {...} }
POST /api/stripe           → Trigger Sync aller Accounts
GET  /api/stripe/chart     → { monthlyByAccount: [...], monthlyTotal: [...] }
```

### 6.3 Shopify
```
GET  /api/shopify/auth?shop=meinshop.myshopify.com
GET  /api/shopify/callback?code=...&state=...&shop=...
GET  /api/shopify/shops    → { shops: [...] }
DELETE /api/shopify/shops?shop=...
POST /api/shopify/sync     → { synced: N }
```

### 6.4 Ausgaben
```
GET  /api/expenses         → { expenses: [...] }
POST /api/expenses         → { description, amount, category, account_name, date }
DELETE /api/expenses/:id
GET  /api/expenses/category → { data: [...] }
```

### 6.5 Profit
```
GET  /api/profit           → { revenue, expenses, profit, margin, mrr, growth }
GET  /api/profit/chart     → { data: [...12 Monate...], prevData: [...Vorjahr...] }
GET  /api/profit/month-detail?month=YYYY-MM
```

### 6.6 System
```
GET  /api/health           → { status: 'ok', timestamp }
GET  /api/health/system   → { db: 'ok', stripe: 'ok|warning|error', shopify: 'ok|warning|error' }
```

### 6.7 Sonstige
```
GET  /api/export?format=csv&month=YYYY-MM
GET  /api/sync             → Cron-Trigger (CRON_SECRET Header)
GET  /api/alerts           → { alerts: [...] }
GET  /api/transactions?limit=N&offset=N
POST /api/revolut          → { completed_at, description, amount, fee, currency, state, balance }
```

---

## 7. Authentifizierung

Das System verwendet **JWT** (jsonwebtoken) mit einem aus 1Password geladenen Secret.

### 7.1 Login-Flow
1. POST `/api/auth/login` → JWT Token (`fd_token`)
2. Token wird im Browser `localStorage` gespeichert
3. Jeder Request sendet `Authorization: Bearer <token>` Header
4. `AuthLayout` prüft Token auf jeder Seite via `/api/auth/me`

### 7.2 Admin-Guard
```typescript
if (user.role !== 'admin') {
  router.push('/');
}
```

---

## 8. Dashboard-Funktionen

### 8.1 KPI Cards (Übersicht)
- **Einnahmen:** Stripe + Shopify (aktueller Monat)
- **Ausgaben:** DB `expenses` Tabelle
- **Profit:** Revenue − Expenses
- **MRR:** Stripe Subscriptions
- **Transaktionen:** Stripe Charge-Count

### 8.2 Charts
| Chart | Typ | Datenquelle |
|-------|-----|-------------|
| Profit-Trend | Line | `/api/profit/chart` (12 Monate + Vorjahr) |
| Einnahmen nach Quelle | Stacked Bar | Stripe vs Shopify |
| Ausgaben pro Monat | Bar | `/api/expenses/category` |
| Revenue by Source | Pie | Stripe vs Shopify |
| Ausgaben nach Kategorie | Doughnut | `/api/expenses/category` |

### 8.3 Monats-Drilldown
Klick auf Monat (01–12) unter dem Profit-Trend → Modal mit:
- Revenue + Vormonats-%
- Expenses + Vormonats-%
- Profit + Delta

### 8.4 System-Health
Header oben rechts zeigt:
- **DB** (grün/rot)
- **Stripe** (grün = Accounts vorhanden, gelb = keine Accounts, rot = Fehler)
- **Shopify** (grün = Shops verbunden, gelb = keine Shops, rot = Fehler)

---

## 9. Deployment & Umgebungsvariablen

### 9.1 Lokal (.env)
```env
DB_HOST=n8me.your-database.de
DB_PORT=5432
DB_NAME=auywfy_db1
DB_USER=auywfy_1
DB_PASS=<aus 1Password>
JWT_SECRET=<aus 1Password>
CRON_SECRET=<aus 1Password>
SHOPIFY_CLIENT_ID=<aus 1Password>
SHOPIFY_CLIENT_SECRET=<aus 1Password>
SHOPIFY_REDIRECT_URI=https://finanzdashboard-roan.vercel.app/api/shopify/callback
NEXT_PUBLIC_BASE_URL=https://finanzdashboard-roan.vercel.app
```

### 9.2 Vercel Production ENV
Alle obigen Variablen sind auch in Vercel als Production Environment Variables gesetzt:
```bash
npx vercel env add DB_HOST production
npx vercel env add DB_PASS production
# ...usw
```

### 9.3 1Password Vault `hermes_01`
| Item | Enthält |
|------|---------|
| `Finanzdashboard Github` | GitHub Classic Token |
| `vercel apikey` | Vercel API Token |
| `Stripe Accounts` | Multiple Stripe Secret Keys |
| `Shopify App Finanzdashboard` | Client ID + Secret |
| `Revolut Händler API (Produktion)` | Secret Key |
| `Revolut Händler API (Öffentlicher Key)` | Public Key |

### 9.4 Cron Job
```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/sync",
      "schedule": "0 3 * * *"
    }
  ]
}
```
Täglicher Sync um 03:00 UTC. Authentifiziert via `CRON_SECRET` Header.

---

## 10. Zukunftsausblick

| # | Feature | Status |
|---|---|---|
| 1 | ✅ Stripe Multi-Account | Done |
| 2 | ✅ Shopify OAuth2 | Done |
| 3 | ✅ Revolut CSV Upload | Done |
| 4 | ✅ Budget-Ziele | Done |
| 5 | ✅ YoVergleich | Done |
| 6 | ✅ System-Health | Done |
| 7 | ✅ Mobile Responsive | Done |
| 8 | ✅ Tabulator-Tabelle | Done |
| 9 | ✅ Monats-Drilldown | Done |
| 10 | **Email-Berichte** | Offen |
| 11 | **Light/Dark Toggle** | Offen |
| 12 | **Rechnungs-PDF Upload** | Offen |
| 13 | **Steuer-Modus** | Offen |
| 14 | **Multi-Currency** | Offen |
| 15 | **Kunden-LTV** | Offen |

---

## 11. Troubleshooting

### 11.1 `Oauth error application_cannot_be_found`
- Ursache: Veraltete `SHOPIFY_CLIENT_ID`
- Fix: Aus 1Password aktualisieren, redeployen

### 11.2 `SyntaxError: Unexpected token '<'`
- Ursache: Defekte Template Literals im Frontend (`Authorization: *** ${token}`)
- Fix: `` `Bearer ${token}` `` verwenden

### 11.3 Datenbank-Verbindungsfehler
- Prüfe ob `DB_HOST`, `DB_PASS` in `.env` korrekt sind
- Test: `node -e "require('pg').Pool({...}).query('SELECT NOW()')"`

### 11.4 Stripe zeigt €0.00
- Ursache: Nur Test-Keys im Vault
- Fix: Live-Keys über `/admin/integrations` hinzufügen

### 11.5 404 auf `/admin/stripe`
- Ursache: Seite wurde nach `/admin/integrations` verschoben
- Fix: `next.config.mjs` enthält Redirect: `/admin/stripe → /admin/integrations`

---

*Diese Dokumentation wurde automatisch von Hermes Agent generiert und spiegelt den Stand vom 20.12.2026 wider.*
