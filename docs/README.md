# Finanzdashboard — Projektdokumentation

**Erstellt:** 20.12.2026  
**Aktualisiert:** 20.12.2026 (v2.0 — Forecasting, ROI Tracker, Ziele)  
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

Das Finanzdashboard ist eine Next.js-Anwendung mit App Router, die Einnahmen, Ausgaben und Profit über mehrere Quellen aggregiert. Es integriert **Stripe** (multi-account), **Shopify** (via OAuth2), **Revolut** (via CSV-Upload) und **Marketing-Kampagnen** (ROI Tracking), bietet Chart.js-Visualisierungen, Forecasting, Budget-Ziele mit Fortschrittsbalken, System-Health-Monitoring und ein Admin-Panel für die Verwaltung von Integrationen.

**Live:** `https://finanzdashboard-roan.vercel.app`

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
Finanzdashboard/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # Dashboard (5 Tabs: Übersicht, Einnahmen, Ausgaben, Transaktionen, Alerts)
│   ├── layout.tsx                # Root-Layout mit Inter-Font + AuthLayout
│   ├── globals.css               # Tailwind v4 + Dark-Theme CSS-Variablen
│   ├── login/page.tsx            # Login/Register mit Shadcn-Card
│   ├── transactions/page.tsx     # Paginierte Stripe-Transaktionen
│   ├── expenses/page.tsx         # Tabulator-Tabelle mit Sort, Filter, CSV-Export, DnD-Upload
│   ├── calendar/page.tsx         # Kalender-Seite (Platzhalter)
│   ├── budget/page.tsx           # Budget-Ziele mit Progress-Bar
│   ├── goals/page.tsx            # Jahres-/Quartals-/Monatsziele setzen
│   ├── revolut/page.tsx          # Revolut CSV-Upload (Drag & Drop)
│   ├── marketing/page.tsx        # ROI Tracker: Marketing-Kanäle mit Ausgaben vs. Einnahmen
│   ├── admin/
│   │   ├── layout.tsx            # Admin-Seiten-Layout
│   │   ├── page.tsx              # Benutzerverwaltung (Rollen-Edit)
│   │   └── integrations/page.tsx # Stripe Account CRUD + Shopify OAuth/Sync
│   └── api/
│       ├── auth/{register,login,me}/route.ts
│       ├── stripe/{route.ts,chart/route.ts}        # Multi-Account Summary + Charts
│       ├── expenses/{route.ts,[id]/route.ts,category/route.ts}
│       ├── transactions/route.ts
│       ├── profit/{route.ts,chart/route.ts,month-detail/route.ts}  # Profit + YoY + Drilldown
│       ├── alerts/route.ts
│       ├── export/route.ts
│       ├── sync/route.ts         # Täglicher Cron (CRON_SECRET)
│       ├── budgets/route.ts
│       ├── revolut/route.ts
│       ├── goals/route.ts
│       ├── forecast/route.ts     # Lineare Regression: Umsatz-Prognose
│       ├── webhooks/stripe/route.ts  # Stripe Webhook (charge.succeeded)
│       ├── marketing/
│       │   ├── channels/route.ts   # Kanäle + KPIs (ROI, ROAS, CPA, CTR)
│       │   └── campaigns/route.ts  # Kampagnen CRUD + Inline-Edit
│       ├── admin/{users,stripe-accounts}/route.ts
│       └── shopify/{auth,callback,shops,sync}/route.ts
├── components/
│   ├── auth-layout.tsx           # Auth-Guard + Sidebar-Wrap + Mobile Overlay
│   ├── sidebar.tsx               # Navigation mit Hamburger-Menü
│   └── ui/                       # Shadcn-Komponenten (Button, Card, Input, Badge, Progress, Select)
├── lib/
│   ├── db.ts                     # pg.Pool mit Remote-PostgreSQL
│   ├── auth.ts                   # bcrypt + JWT (sign/verify/hash)
│   ├── utils.ts                  # cn() Helper für Tailwind-Merging
│   └── stripe.ts                 # Multi-Account Stripe Logic
├── scripts/
│   ├── db-dashboard.cjs          # Setup expenses + alerts
│   ├── db-shopify.cjs            # Setup shopify_shops, oauth_states, orders
│   ├── setup-budgets.cjs         # Setup budgets + revolut_transactions
│   └── db-marketing.cjs          # Setup marketing_channels + campaigns
├── src/config/
│   ├── schema.sql                # DDL users, transactions, uploads (historisch)
│   ├── stripe-schema.sql         # DDL stripe_payments
│   ├── stripe-accounts-schema.sql# DDL stripe_accounts
│   ├── dashboard-schema.sql    # DDL expenses, alerts
│   └── marketing-schema.sql      # DDL marketing_channels, campaigns
├── docs/
│   └── README.md                 # Diese Datei
├── next.config.mjs               # Standalone-Output + ENV-Mapping + Redirects
├── vercel.json                   # Cron: 0 3 * * * → /api/sync
├── tailwind.config.ts            # Dark-Mode: "class"
├── postcss.config.cjs            # PostCSS mit @tailwindcss/postcss
└── package.json                  # Dependencies: next, react, pg, stripe, chart.js, tabulator-tables, bcryptjs, jsonwebtoken
```

---

## 4. Datenbank-Schema

### Tabellen (14 insgesamt)

| Tabelle | Zweck |
|---------|-------|
| `users` | Auth: email, password_hash, role (user/admin) |
| `transactions` | Stripe-Charges (historisch, legacy) |
| `uploads` | Upload-Metadaten (legacy) |
| `stripe_payments` | Stripe-Charges mit account_id, amount, status, paid |
| `stripe_accounts` | Multi-Account: name, secret_key, mode (live/test), active |
| `expenses` | Ausgaben: description, amount, category, date, account_name |
| `alerts` | Demo-Alerts: type, message, threshold, active |
| `shopify_shops` | Verbundene Shops: domain, access_token, scope |
| `shopify_oauth_states` | OAuth-State-Zuordnung: state → user_id |
| `shopify_orders` | Bestellungen: order_id, total_price, currency, status |
| `budgets` | Budget-Ziele: type (revenue/expense), target_amount, current_amount |
| `revolut_transactions` | CSV-Importe: description, amount, currency, date |
| `goals` | Zielvorgaben: type (yearly/quarterly/monthly), year, quarter, month, target_amount, current_amount |
| `marketing_channels` | Marketing-Kanäle: name, category, color |
| `marketing_campaigns` | Kampagnen: channel_id, budget, spent, revenue_attributed, clicks, impressions, conversions, active |

---

## 5. Features & Routen

### Seiten

| Route | Beschreibung |
|-------|-------------|
| `/` | Dashboard mit 5 Tabs: Übersicht, Einnahmen, Ausgaben, Transaktionen, Alerts |
| `/login` | Login/Register mit JWT |
| `/transactions` | Paginierte Stripe-Charges-Tabelle |
| `/expenses` | Tabulator-Tabelle: Sort, Filter, Paginierung, CSV-Export, DnD-Upload |
| `/calendar` | Kalender-Platzhalter |
| `/budget` | Budget-Ziele mit Progress-Bar |
| `/goals` | Jahres-/Quartals-/Monatsziele setzen |
| `/revolut` | Revolut CSV-Upload (Drag & Drop) |
| `/marketing` | ROI Tracker: Marketing-Kanäle, Kampagnen, Charts |
| `/admin` | Benutzerverwaltung (Rollen-Edit) |
| `/admin/integrations` | Stripe Account CRUD + Shopify OAuth/Sync |

### Sidebar-Navigation

Dashboard · Transaktionen · Ausgaben · Revolut · Budget · Ziele · **ROI Tracker** · Kalender · Admin

---

## 6. API-Endpunkte

### Auth
- `POST /api/auth/register` — Registrierung
- `POST /api/auth/login` — Login + JWT
- `GET /api/auth/me` — Aktueller User

### Stripe
- `GET /api/stripe` — Summary, Total, Sync, Accounts
- `GET /api/stripe/chart` — Monatliche Einnahmen pro Account + Vorjahresdaten

### Profit & Forecasting
- `GET /api/profit` — Profit, MRR, Growth, Margin pro Account + Gesamt
- `GET /api/profit/chart` — 12-Monats-Daten (Revenue, Expenses, Profit) + Vorjahresdaten
- `GET /api/profit/month-detail?month=YYYY-MM` — Monatsdetail + Vormonatsvergleich
- `GET /api/forecast` — Lineare Regression: 3-Monats-Prognose mit Confidence + Slope

### Expenses
- `GET /api/expenses` — Alle Ausgaben
- `POST /api/expenses` — Neue Ausgabe
- `DELETE /api/expenses/[id]` — Ausgabe löschen
- `GET /api/expenses/category` — Ausgaben nach Kategorie (aktueller Monat)

### Transaktionen
- `GET /api/transactions?limit=N&offset=N` — Paginierte Stripe-Charges

### Alerts
- `GET /api/alerts` — Aktive Alerts

### Export
- `GET /api/export?format=csv` — CSV-Export monatlich gruppiert

### Budget
- `GET /api/budgets` — Budget-Ziele
- `POST /api/budgets` — Budget-Ziel setzen

### Revolut
- `GET /api/revolut` — Revolut-Transaktionen
- `POST /api/revolut` — CSV-Import

### Ziele
- `GET /api/goals?year=YYYY` — Ziele pro Jahr
- `POST /api/goals` — Ziel setzen

### Marketing / ROI Tracker
- `GET /api/marketing/channels` — Kanäle + KPIs (ROI, ROAS, CPA, CTR)
- `POST /api/marketing/channels` — Neuen Kanal anlegen
- `GET /api/marketing/campaigns` — Kampagnen mit KPIs
- `POST /api/marketing/campaigns` — Neue Kampagne anlegen
- `PATCH /api/marketing/campaigns/[id]` — Kampagne bearbeiten
- `DELETE /api/marketing/campaigns/[id]` — Kampagne löschen

### Shopify
- `GET /api/shopify/auth` — OAuth-Init (State + Redirect)
- `GET /api/shopify/callback` — OAuth-Callback (Token-Exchange)
- `GET /api/shopify/shops` — Verbundene Shops
- `POST /api/shopify/sync` — Manueller Order-Sync

### Sync & Webhooks
- `GET /api/sync` — Täglicher Stripe-Sync (CRON_SECRET)
- `POST /api/webhooks/stripe` — Stripe Webhook (charge.succeeded)

### Admin
- `GET /api/admin/users` — Alle User
- `PATCH /api/admin/users/[id]` — Rolle ändern
- `GET /api/admin/stripe-accounts` — Alle Stripe-Accounts
- `POST /api/admin/stripe-accounts` — Account hinzufügen
- `PATCH /api/admin/stripe-accounts/[id]` — Account bearbeiten
- `DELETE /api/admin/stripe-accounts/[id]` — Account löschen

### Health
- `GET /api/health` — DB-Timestamp
- `GET /api/health/system` — DB · Stripe · Shopify Status

---

## 7. Authentifizierung

JWT-basiert. Token wird im `localStorage` gespeichert (`fd_token`) und per `Authorization: Bearer <token>` Header gesendet.

**Admin-Guard:** Prüft `role === 'admin'` im JWT-Payload. Nicht-Admin wird bei Admin-Routen auf `/` umgeleitet.

**Demo-User:**
- Email: `test@example.com`
- Passwort: `test1234`
- Rolle: `admin`

---

## 8. Dashboard-Funktionen

### Übersicht-Tab
- **KPI Cards:** Einnahmen, Ausgaben, Profit, MRR, Transaktionen, Jahresziel (mit Fortschrittsbalken)
- **Profit-Trend:** Area-Line-Chart mit aktuellem Jahr (grün) vs. Vorjahr (grau, gestrichelt)
- **Umsatz vs. Ziel:** Liniendiagramm (kumuliert) mit 1/3/6/12 Monats-Selektor
- **Forecast-Chart:** Historische Daten + 3-Monats-Prognose mit Confidence-% und Trend-Slope
- **Monats-Drilldown:** Buttons 01–12 → Modal mit Vormonatsvergleich
- **System-Health:** DB · Stripe · Shopify Status-Badges oben rechts

### Einnahmen-Tab
- **Stacked Bar:** Einnahmen nach Quelle (Stripe + Shopify)
- **Pie Chart:** Revenue by Source
- **Account Cards:** Detail pro Stripe-Account (Gesamt, Monat, Jahr, Transaktionen)

### Ausgaben-Tab
- **Neue Ausgabe-Formular:** Inline, ohne Seitenwechsel
- **Ausgaben-Bar:** Monatliche Ausgaben
- **Doughnut:** Ausgaben nach Kategorie

### Transaktionen-Tab
- **Paginierte Tabelle:** ID, Account, Betrag, Status, Datum

### Alerts-Tab
- **Aktive Alerts:** revenue_drop, expense_spike (Demo)

### Zeitraum-Selektor
- Letzte 30 Tage · Dieses Quartal · Dieses Jahr · Letztes Jahr

### Mobile Responsive
- Hamburger-Menü mit Overlay auf kleinen Screens
- Alle Charts responsive
- Tabellen horizontal scrollbar

---

## 9. Deployment & Umgebungsvariablen

### Vercel Production ENV

```bash
DB_HOST=n8me.your-database.de
DB_PORT=5432
DB_NAME=auywfy_db1
DB_USER=auywfy_1
DB_PASS=***
JWT_SECRET=***
CRON_SECRET=***
SHOPIFY_CLIENT_ID=***
SHOPIFY_CLIENT_SECRET=***
NEXT_PUBLIC_BASE_URL=https://finanzdashboard-roan.vercel.app
```

### Cron
```json
// vercel.json
{
  "crons": [
    { "path": "/api/sync", "schedule": "0 3 * * *" }
  ]
}
```
Täglicher Stripe-Sync um 03:00 Uhr.

### Build
```bash
cd /opt/data/projekte/Finanzdashboard
npm run build    # next build (Turbopack)
npm run start    # next start (standalone)
```

---

## 10. Zukunftsausblick

### Kurzfristig (nächste 2 Wochen)
- [ ] Email-Berichte: Wöchentlich/Monatlich Profit + MRR per Mail
- [ ] PDF-Beleg-Upload: Zu jeder Ausgabe ein Rechnungs-PDF
- [ ] Toast Notifications: "Gespeichert", "Sync erfolgreich"

### Mittelfristig (nächste 2 Monate)
- [ ] Steuer-Modus: USt.-relevante Ausgaben markieren, Voranmeldungshilfe
- [ ] Automatische Kategorisierung: ML erkennt Kategorie aus Beschreibung
- [ ] Konfigurierbare Alerts: Nutzer setzt eigene Grenzwerte
- [ ] API Caching: Dashboard schneller laden

### Langfristig
- [ ] Bank-Feed via GoCardless/Plaid: Echte Kontobewegungen automatisch
- [ ] Rechnungs-Generierung: Aus Stripe-Charges PDF-Rechnung erstellen
- [ ] Szenario-Planung: "Was wäre wenn"-Slider
- [ ] Kunden-Churn-Analyse: Welche Kunden verlängern nicht?
- [ ] Branchen-Benchmark: Vergleich mit Branchendurchschnitt

---

## 11. Troubleshooting

### "No accounts configured" bei 1Password
- `OP_SERVICE_ACCOUNT_TOKEN` ist abgelaufen
- Neues Token im 1Password Admin-Panel generieren und exportieren

### "application_cannot_be_found" bei Shopify OAuth
- Alte Client-ID verwendet
- Aktuelle ID aus 1Password prüfen (keine Fallbacks!)

### "token_exchange_failed" bei Shopify
- `SHOPIFY_CLIENT_SECRET` ist leer oder falsch
- Keine Fallbacks/Defaults — nur `process.env`

### Template-Literal Bugs in JSX
- Vorherige automatisierte Ersetzungen haben `` `Bearer ${token}` `` zu `` `*** ${token}` `` gemacht
- Bei neuen Dateien immer korrekte Backticks verwenden

### Tabulator SSR-Fehler
- `tabulator-tables` erfordert `dynamic(() => import(...), { ssr: false })`
- Sonst Hydration-Fehler in Next.js

### Build-Fehler: `params` Promise
- Next.js 16 erwartet `{ params: Promise<{ id: string }> }` statt `{ params: { id: string } }`
- `await params` verwenden

---

**Ende der Dokumentation.**
