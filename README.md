# Finance Dashboard

A personal finance tracker built as a full-stack portfolio project. Track accounts, categorise transactions, set budgets, and visualise your financial data with charts.

## Tech Stack

**Backend** — Python 3.12 · Django 6 · Django REST Framework · JWT auth · PostgreSQL
**Frontend** — React 19 · TypeScript · Redux Toolkit · React Router v7 · Recharts · Vite
**Infrastructure** — Docker · Docker Compose · Nginx · Gunicorn

## Features

- **Multi-account support** — track cash, bank cards, and wallets with per-account balance calculated from transactions
- **Categorised transactions** — income, expense, and transfers between accounts; two-level category tree with emoji icons
- **Budget tracking** — set monthly/quarterly/yearly spending limits per category with live progress bars
- **Analytics dashboard** — expenses by category (pie chart), monthly income vs expense (bar chart), net worth over time (line chart), and summary cards
- **JWT authentication** — access + refresh token rotation with automatic silent refresh

## Screenshots

| Dashboard | Transactions |
|-----------|-------------|
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Transactions](docs/screenshots/transactions.jpg) |

| Budgets | Accounts |
|---------|----------|
| ![Budgets](docs/screenshots/budgets.jpg) | ![Accounts](docs/screenshots/accounts.jpg) |

| Categories |
|------------|
| ![Categories](docs/screenshots/categories.jpg) |

## Quick Start (Docker)

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running
- Git

### 1. Clone the repository

```bash
git clone <repository-url>
cd finance-dashboard
```

### 2. Create the environment file

```bash
cp .env.example .env
```

Open `.env` and set a strong secret key:

```env
SECRET_KEY=your-very-long-random-secret-key-here
DEBUG=False
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=finance_dashboard
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=db
DB_PORT=5432

CORS_ALLOWED_ORIGINS=http://localhost
```

### 3. Start all services

```bash
docker compose up --build
```

On first run this will:
1. Pull PostgreSQL, Python, Node, and Nginx images
2. Build the backend and frontend containers
3. Run database migrations automatically
4. Seed 28 default categories (Food, Transport, Salary, etc.)

### 4. Open the app

Navigate to **http://localhost** and register an account.

> The API is available at `http://localhost/api/` and the Django admin at `http://localhost/admin/`.

### Stopping

```bash
docker compose down          # stop containers, keep database volume
docker compose down -v       # stop containers and delete all data
```

## Local Development (without Docker)

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Create a local .env or export variables:
export SECRET_KEY=dev-secret-key
export DB_NAME=finance_dashboard
export DB_USER=postgres
export DB_PASSWORD=postgres
export DB_HOST=localhost

python manage.py migrate
python manage.py seed_categories
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm run dev        # starts Vite dev server on http://localhost:5173
```

The Vite config proxies `/api` requests to `http://localhost:8000`.

### Tests

```bash
# Django tests
cd backend
python manage.py test

# Jest tests
cd frontend
npm test
```

## Project Structure

```
finance-dashboard/
├── backend/
│   ├── apps/
│   │   ├── users/          # custom User model
│   │   ├── accounts/       # bank accounts + balance annotation
│   │   ├── categories/     # two-level category tree
│   │   ├── transactions/   # income / expense / transfers
│   │   ├── budgets/        # spending limits + progress
│   │   └── analytics/      # aggregation endpoints for charts
│   ├── config/             # Django settings, urls, wsgi
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios client + per-resource API modules
│   │   ├── app/            # Redux store + typed hooks
│   │   ├── components/     # Layout, Modal, ProtectedRoute, ErrorBoundary
│   │   ├── features/       # Redux slices (auth, accounts, categories, ...)
│   │   ├── pages/          # Route-level page components
│   │   ├── types/          # TypeScript interfaces
│   │   └── utils/          # formatters, apiError helper
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── .env.example
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `SECRET_KEY` | Django secret key — **change in production** | insecure dev key |
| `DEBUG` | Django debug mode | `False` |
| `ALLOWED_HOSTS` | Comma-separated allowed hostnames | `localhost,127.0.0.1` |
| `DB_NAME` | PostgreSQL database name | `finance_dashboard` |
| `DB_USER` | PostgreSQL username | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | `postgres` |
| `DB_HOST` | PostgreSQL host (use `db` in Docker) | `db` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `CORS_ALLOWED_ORIGINS` | Allowed origins for CORS | `http://localhost` |
