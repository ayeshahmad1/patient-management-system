# Clinic Patient Management System

A receptionist-facing web app for a clinic. Staff log in, register and search
patients, and issue per-doctor daily queue tokens. Built on the **PERN** stack
(PostgreSQL, Express, React, Node.js) with Prisma and JWT auth.

## Features

- 🔐 **Login-protected** — staff sign in before accessing anything (JWT stored in an httpOnly cookie).
- 🆔 **Permanent patient identity** — every patient gets a system-generated unique ID; CNIC and phone are unique and stored digits-only so the same person can never be registered twice.
- 🔎 **Smart search** — find returning patients by name, CNIC, or phone. When a name matches several people, a disambiguation list shows CNIC / phone / age for each.
- 🎫 **Safe token issuing** — each doctor has an independent daily counter that resets to 1 each day. Tokens are generated with a single atomic SQL statement, so concurrent requests can never collide or skip numbers.
- 🖨 **Printable ticket** — a receipt/thermal-printer-friendly slip (token #, doctor, patient, date/time) via the browser print dialog.
- 📋 **Today's queue** — a live board of today's visits grouped by doctor, with waiting / in-progress / done status you can update.
- 🩺 **Doctor management** — add, edit, and activate/deactivate doctors.
- 💵 **Billing** — when issuing a token, staff select one or more services (Checkup, Ultrasound, TVS, CTG, Other Charges) and enter each charge. The visit total is computed automatically and saved atomically with the token.
- 📈 **Daily revenue** — pick any date to see a category-wise breakdown (patient count + amount) and grand total, computed live from the database.

## Tech stack

| Layer     | Technology                                  |
| --------- | ------------------------------------------- |
| Frontend  | React 19 (Vite), plain CSS                  |
| Backend   | Node.js + Express                           |
| Database  | PostgreSQL (hosted on Supabase)             |
| ORM       | Prisma 7 (with the `@prisma/adapter-pg` driver) |
| Auth      | JWT (httpOnly cookie) + bcrypt password hashing |

## Project structure

```
patient management system/
├── client/                  # React frontend (Vite)
│   └── src/
│       ├── api/client.js     # fetch wrapper (sends cookie, surfaces errors)
│       ├── context/          # AuthContext (who is logged in)
│       ├── components/       # Navbar, PatientCard
│       ├── pages/            # Login, Home, Register, Search, IssueToken,
│       │                     #   TicketPrint, QueueView, Doctors
│       └── styles/print.css  # printable-ticket styling
├── server/                  # Express backend
│   ├── index.js              # app entry, mounts all routes
│   ├── lib/prisma.js         # shared Prisma client (pg adapter)
│   ├── routes/               # auth, patients, doctors, tokens, services, reports
│   ├── controllers/          # request handlers
│   ├── lib/billing.js        # shared billing validation + shaping helpers
│   ├── middleware/           # requireLogin (JWT gate)
│   ├── scripts/              # seedAdmin.js, seedServices.js
│   ├── prisma/schema.prisma  # database schema
│   └── prisma.config.ts      # Prisma CLI config (migrations use DIRECT_URL)
└── README.md
```

## Prerequisites

- **Node.js 18+** (developed on Node 22). Check with `node --version`.
- A **PostgreSQL database**. This project is set up for a free
  [Supabase](https://supabase.com) project, but any PostgreSQL works.

## Setup

### 1. Install dependencies

Run these once, in two separate steps:

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure the database connection

In the `server/` folder, copy the example env file and fill in your values:

```bash
cd server
cp .env.example .env
```

Open `.env` and set the variables (see the table below). For Supabase, use the
**Transaction pooler** string (port 6543) for `DATABASE_URL` and the **Session
pooler** string (port 5432) for `DIRECT_URL`, both found under the project's
green **Connect** button.

### 3. Create the database tables

From the `server/` folder:

```bash
npx prisma migrate dev
```

This creates all tables (Patient, Doctor, DailyToken, Visit, User) and records
the migration in `server/prisma/migrations/`.

### 4. Create the first admin login

Still in `server/`:

```bash
npm run seed
```

Default credentials are **`admin` / `admin123`** (override by setting
`ADMIN_USERNAME` / `ADMIN_PASSWORD` in `.env` before running the seed).

### 5. Seed the billing service catalogue

Still in `server/`, create the 5 fixed service categories:

```bash
npm run seed:services
```

This is safe to re-run (it upserts by name).

## Running the app (development)

The frontend and backend run as two programs, so use **two terminals**:

**Terminal 1 — backend** (http://localhost:4000):

```bash
cd server
npm run dev
```

**Terminal 2 — frontend** (http://localhost:5173):

```bash
cd client
npm run dev
```

Open **http://localhost:5173** and log in with the admin account. During
development, the React app proxies any `/api/...` request to the backend on
port 4000 (configured in `client/vite.config.js`), so everything behaves as a
single origin.

## Environment variables

All live in `server/.env` (never commit this file — it's git-ignored):

| Variable        | Required | Description                                                                 |
| --------------- | -------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`  | yes      | Runtime DB connection. Supabase **Transaction pooler** (port 6543), keep `?pgbouncer=true`. |
| `DIRECT_URL`    | yes      | Migration DB connection. Supabase **Session pooler** (port 5432).           |
| `JWT_SECRET`    | yes      | Long random string used to sign login tokens. Generate with the command below. |
| `PORT`          | no       | Backend port (defaults to `4000`).                                          |
| `CLINIC_TZ`     | no       | Clinic IANA timezone for day boundaries (defaults to `Asia/Karachi`).       |
| `ADMIN_USERNAME`| no       | Username for the seeded admin (defaults to `admin`).                        |
| `ADMIN_PASSWORD`| no       | Password for the seeded admin (defaults to `admin123`).                     |

Generate a strong `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Available scripts

**server/**

| Command                  | What it does                                    |
| ------------------------ | ----------------------------------------------- |
| `npm run dev`            | Start the API with auto-reload                  |
| `npm start`             | Start the API (no auto-reload)                  |
| `npm run seed`           | Create the initial admin user                   |
| `npm run seed:services`  | Create the 5 billing service categories         |
| `npx prisma migrate dev` | Apply schema changes / create tables            |
| `npx prisma studio`      | Open a visual browser for the database          |

**client/**

| Command           | What it does                          |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start the React dev server            |
| `npm run build`   | Build the production bundle (`dist/`) |
| `npm run preview` | Preview the production build          |

## How token numbering stays correct

When a token is issued, the server runs **one** SQL statement that both bumps
the doctor's daily counter and creates the visit:

```sql
WITH bumped AS (
  INSERT INTO "DailyToken" ("doctorId", "visitDate", "lastToken")
  VALUES ($doctor, $today, 1)
  ON CONFLICT ("doctorId", "visitDate")
  DO UPDATE SET "lastToken" = "DailyToken"."lastToken" + 1
  RETURNING "lastToken"
)
INSERT INTO "Visit" (...) SELECT ..., "lastToken" FROM bumped RETURNING ...;
```

Because it's a single atomic statement, PostgreSQL locks the counter row while
incrementing it — so simultaneous requests (from any number of computers) are
serialized and every token number is unique and gapless. The same statement
also inserts the visit and all bill items, so a token is never issued without
its billing.

Two extra safeguards make this robust for multi-computer use:

- **The clinic day is decided by the database**, not by any app server's clock
  (`(now() AT TIME ZONE $CLINIC_TZ)::date`). Every computer — and every backend
  instance — therefore agrees on which day a token belongs to, even at midnight.
  Each visit stores this as `visitDay`, which the queue and revenue report use.
- **A unique index** on `(doctorId, visitDay, tokenNumber)` means the database
  itself will reject any duplicate token number — a last line of defence even
  against a future bug.

> **Timezone:** set `CLINIC_TZ` (e.g. `Asia/Karachi`) in `.env`. It defaults to
> `Asia/Karachi` if unset.

## Deployment

Not configured yet. The app is structured so both the API and the built React
frontend can later be served from a single web service (e.g. Render.com).
