# Sweety — Blood Glucose Tracker

A full-stack healthcare web application that enables diabetes patients to securely track daily blood glucose readings across four meal-time slots, manage their reading history, and analyze daily, month-to-date, and previous-month glucose trends.

## 1. Problem Statement
Patients managing diabetes need a simple, reliable way to log their blood glucose readings at consistent daily intervals (fasting, after breakfast, after lunch, after dinner), prevent duplicate or invalid entries, and review accurate statistical summaries over time.

## 2. Features
- **Secure Authentication**: User registration and login with bcrypt password hashing and JWT-based session management.
- **4-Slot Daily Tracking**: Record up to 4 readings per day (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`) with database-level uniqueness and transaction-safe daily limit enforcement.
- **Complete Reading CRUD**: Add, view, filter by date, sort, paginate, edit, and delete readings with confirmation dialogs.
- **Accurate Reporting**:
  - **Daily Report**: Highest, lowest, average (rounded to 1 decimal place), total readings, and slot breakdown.
  - **Month-to-Date Report**: Inclusive from the 1st of the selected month through the selected date.
  - **Previous Month Report**: Complete calendar month immediately preceding the selected date's month (handles year boundaries and leap years).
- **Interactive Trend Chart**: Recharts line chart visualizing actual month-to-date glucose readings.
- **Responsive Healthcare UI**: Clean medical-grade dashboard built with React, Tailwind CSS, and Lucide icons.

## 3. Technology Stack
- **Frontend**: React 18, Vite, React Router, Axios, Tailwind CSS v4, Recharts, Lucide React
- **Backend**: Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, Helmet, CORS
- **Database**: PostgreSQL (`pg` with parameterized queries & transactions)
- **Testing**: Jest, Supertest
- **DevOps**: Docker Compose (PostgreSQL 16)

## 4. Architecture & Folder Structure
```text
sweety-glucose-tracker/
├── client/                     # React + Vite frontend
│   └── src/
│       ├── components/         # Reusable UI, layout, modals, dialogs
│       ├── context/            # AuthContext for JWT & user state
│       ├── pages/              # Login, Register, Dashboard, Readings, Reports, Profile
│       ├── services/           # Axios API clients
│       └── utils/              # Constants, date & status helpers
├── server/                     # Node.js + Express backend
│   ├── scripts/seed.js         # Idempotent demo data seeder
│   ├── src/
│   │   ├── config/             # PostgreSQL pool & init.sql schema
│   │   ├── controllers/        # HTTP request/response handlers
│   │   ├── middleware/         # Auth, validation, error handling
│   │   ├── routes/             # Express route definitions
│   │   ├── services/           # Business logic & SQL queries
│   │   ├── utils/              # Constants & AppError
│   │   └── validators/         # express-validator schemas
│   └── tests/                  # Jest + Supertest integration tests
├── docker-compose.yml          # PostgreSQL 16 container setup
├── .env.example                # Environment variable template
└── README.md
```

## 5. Database Schema
- **`users`**: `id` (PK), `name`, `email` (UNIQUE), `password_hash`, `created_at`, `updated_at`
- **`readings`**: `id` (PK), `user_id` (FK -> `users.id ON DELETE CASCADE`), `reading_date` (`DATE`), `time_slot` (`CHECK` constraint for 4 allowed slots), `glucose_value` (`INTEGER CHECK 40..600`), `created_at`, `updated_at`, `UNIQUE (user_id, reading_date, time_slot)`
- **Index**: `idx_readings_user_date` on `(user_id, reading_date DESC)`

## 6. Setup & Installation

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ (or Docker Desktop)

### 1. Environment Configuration
Copy `.env.example` to `server/.env` and update the values:
```bash
cp .env.example server/.env
```

### 2. Start PostgreSQL (via Docker Compose)
```bash
docker compose up -d
```

### 3. Install Dependencies & Start Backend
```bash
cd server
npm install
npm run seed   # Optional: populate demo user & sample readings
npm run dev
```

### 4. Install Dependencies & Start Frontend
```bash
cd client
npm install
npm run dev
```

## 7. API Endpoints
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/profile` — Get authenticated user profile
- `POST /api/readings` — Create a reading (enforces 4/day & unique slot)
- `GET /api/readings` — List readings (supports `date`, `sortOrder`, `page`, `limit`)
- `GET /api/readings/:id` — Get single reading
- `PUT /api/readings/:id` — Update reading
- `DELETE /api/readings/:id` — Delete reading
- `GET /api/reports/daily?date=YYYY-MM-DD` — Daily report
- `GET /api/reports/month-to-date?date=YYYY-MM-DD` — Month-to-date report
- `GET /api/reports/monthly?date=YYYY-MM-DD` — Previous-month report

## 8. Testing
Ensure `TEST_DATABASE_URL` is configured in `server/.env` pointing to an isolated test database, then run:
```bash
cd server
npm test
```

## 9. Demo Credentials (from `npm run seed`)
- **Email**: `demo@sweety.app`
- **Password**: `SweetyDemo123!`

## 10. Screenshots

| View | Preview |
| :--- | :--- |
| **Login** | ![Login Page](screenshots/login.png) |
| **Dashboard** | ![Dashboard](screenshots/dashboard.png) |
| **Readings** | ![Readings](screenshots/readings.png) |
| **Reports & Trend Chart** | ![Reports](screenshots/reports.png) |
| **Mobile Dashboard** | ![Mobile Dashboard](screenshots/mobile-dashboard.png) |
| **Tablet Dashboard** | ![Tablet Dashboard](screenshots/tablet-dashboard.png) |

## 11. Notes

### Assumptions
- Glucose values are recorded as whole numbers in `mg/dl` between `40` and `600`.
- Dates are evaluated in `YYYY-MM-DD` format using local calendar dates and cannot be in the future.
- Empty report periods return `null` for `highest`, `lowest`, and `average` with `totalReadings: 0` so empty states are rendered clearly instead of misleading zeros.
- `docker-compose.yml` provisions PostgreSQL 16; the Node.js API and React client run locally via `npm run dev` / `npm start` (or against any PostgreSQL connection string such as Neon).

### What I Would Improve With More Time
- Add React Testing Library component tests for `ReadingModal` and `Dashboard` alongside the backend Jest + Supertest suite.
- Add Redis caching for report aggregations (invalidated on reading `POST`/`PUT`/`DELETE`) and BullMQ scheduled daily reminders for patients with fewer than 4 readings.
- Support CSV/PDF report export and an optional clinician/doctor read-only view.
- Split the frontend bundle (`Recharts` lazy-loaded on `/reports`) to reduce the main JS chunk size.
