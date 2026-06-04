# CodeRev AI: AI Code Review Assistant

CodeRev AI is a production-style, full-stack SaaS web application designed to help developers audit code quality, detect runtime bugs, review security leaks, estimate complexities, and generate unit tests using Large Language Models.

Designed with **Clean Layered Architecture** (FastAPI) and modern styling (Next.js 15), this project remains modular and simple enough for a student developer to explain, yet robust enough for production settings.

---

## Technical Stack

* **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide Icons
* **Backend**: FastAPI (Python), Uvicorn Web Server
* **Database**: PostgreSQL (Relational Storage)
* **ORM**: SQLAlchemy 2.0 (Type-Annotated models)
* **Authentication**: JWT (JSON Web Tokens) with direct password hashing via Bcrypt
* **AI Integration**: OpenAI Chat Completion API (with a fully functional local Mock audit fallback)
* **Deployment**: Docker & Docker Compose

---

## Architectural Layout

The backend follows a strict **Clean Architecture** pattern to separate logic concern layers:

```
[ Next.js 15 Frontend ]
        │ (HTTP / JSON Requests)
        ▼
[ Controller Layer (FastAPI Routers) ]  <-- App Input Validation (Pydantic)
        │
        ▼
[ Service Layer (Business Logic) ]      <-- JWT Auth, Password hashing, OpenAI integration
        │
        ▼
[ Repository Layer (DB Mutations) ]     <-- Decoupled database queries
        │
        ▼
[ Database Layer (SQLAlchemy ORM) ]     <-- PostgreSQL connection and Schema
```

---

## Project Directory Tree

```
coderev/
├── backend/
│   ├── app/
│   │   ├── api/            # Controller: API Routes (auth.py, reviews.py)
│   │   ├── core/           # Security, config loading settings
│   │   ├── database/       # DB session pool context
│   │   ├── models/         # SQLAlchemy DB models (user, review)
│   │   ├── schemas/        # Pydantic validation schemas
│   │   ├── repositories/   # DB data access abstractions
│   │   ├── services/       # Core logic (auth_service, openai_service)
│   │   └── main.py         # Entrypoint
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js Pages (Dashboard, Login, Register)
│   │   ├── components/     # UI elements
│   │   ├── context/        # Auth state context provider
│   │   ├── services/       # API Fetch handlers
│   │   └── types/          # TypeScript definitions
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## Setup & Running Locally

### Option A: Standard Local Run

This option runs the frontend and backend directly on your machine. You will need **Python 3.10+**, **Node.js 18+**, and a running **PostgreSQL** instance.

#### 1. Setup Postgres Database
Ensure you have a PostgreSQL database created named `coderev` listening on port `5432` with username `postgres` and password `postgres`.

#### 2. Startup Backend Service
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```
The API documentation will be available at `http://localhost:8000/docs`.

#### 3. Startup Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your web browser.

---

### Option B: Docker Compose (Recommended)

Docker automates all setup. You only need **Docker** installed.

Launch the entire stack (Database, FastAPI backend, Next.js frontend):
```bash
docker-compose up --build
```
* **Frontend**: `http://localhost:3000`
* **Backend API**: `http://localhost:8000`
* **PostgreSQL Database**: `localhost:5432`

*Note: The backend default settings launch in `MOCK_OPENAI=True` mode, providing smart simulated code audits immediately without needing a paid OpenAI API key.*

---

## REST API Specification

### Authentication Enpoints
* `POST /register`: Accepts a JSON body containing `username`, `email`, and `password`. Returns created user.
* `POST /login`: Validates password credentials, returning JWT access token and refresh token.
* `POST /refresh-token`: Rotates access tokens using a valid refresh token payload.
* `GET /me` *(Protected)*: Returns active user details.

### Code Review Endpoints (All require Bearer Access Token)
* `POST /review`: Audits the submitted code snippet for bugs, quality score, recommendations, and complexity.
* `POST /generate-tests`: Generates unit tests in Jest, Pytest, or JUnit matching the requested language.
* `POST /explain`: Provides variable scope logs, high-level purpose summary, and line-by-line breakdown explanations.
* `GET /history`: Returns a user's chronological list of previous code audits.
* `DELETE /history/{id}`: Deletes a specific audit record.

---

## Production Deployment Guides

### Deploying to Render

Render offers quick, free-tier container hosting.

1. **Database**:
   * Create a **New PostgreSQL** database on Render.
   * Note down the internal/external Database URL.
2. **Backend**:
   * Create a **New Web Service** connected to your GitHub repository.
   * Set **Root Directory** to `backend`.
   * Environment: `Docker` (or python if deploying without container).
   * Add Env variables:
     * `DATABASE_URL`: Connection string of your Render Postgres DB.
     * `SECRET_KEY`: A secure random hash.
     * `OPENAI_API_KEY`: Your OpenAI key.
     * `MOCK_OPENAI`: `False`.
3. **Frontend**:
   * Create a **New Web Service** connected to your GitHub repository.
   * Set **Root Directory** to `frontend`.
   * Environment: `Docker`.
   * Add Env variable:
     * `NEXT_PUBLIC_API_URL`: The public URL of your FastAPI backend service on Render.

---

### Deploying to Railway

Railway is highly optimized for multi-service templates.

1. **Provision services**:
   * Click **New Project** -> **Provision PostgreSQL**.
   * Click **New Project** -> **GitHub Repo** -> Deploy the `backend` folder.
   * Click **New Project** -> **GitHub Repo** -> Deploy the `frontend` folder.
2. **Configure Bindings**:
   * In the backend service, reference the database by adding variable: `DATABASE_URL` -> `${{Postgres.DATABASE_URL}}`.
   * Add `SECRET_KEY` and `OPENAI_API_KEY`.
   * In the frontend service, add variable: `NEXT_PUBLIC_API_URL` -> Reference the domain generated by Railway for your backend service.

---

## Student Explanation Cheat Sheet

If you are presenting this project in college, prepare to explain these key concepts:

1. **FastAPI & Uvicorn**: FastAPI uses standard Python type hints to generate interactive API documentations automatically. Uvicorn acts as the high-speed ASGI web server running the async event loops.
2. **SQLAlchemy 2.0 ORM**: Maps Python classes directly to database rows. Instead of raw SQL strings, we use database query methods which prevent SQL Injections.
3. **Bcrypt Password Hashing**: Hashing is one-way. We never store passwords in plaintext. Salting ensures that even if two users choose the same password, their hashed signatures in the DB are completely different.
4. **JWT Auth**: Access tokens have expiration times. Once verified, the client sends this token in the header of subsequent requests, avoiding database logins on every query.
5. **Prompt Engineering**: The OpenAI prompts specify the exact output JSON schema. This guarantees that OpenAI outputs structurally sound JSON which Python parses using standard dictionaries without crash.
