# PhysicsAI Platform

An AI-powered Tamil Nadu State Board Physics tutoring platform built for Class 9–12 students.

## 🚀 Quick Start

### Prerequisites
- Python 3.13+
- Node.js 20+
- PostgreSQL (or Docker)
- Redis (or Docker)

### 1. Start Services with Docker
```bash
docker compose up -d postgres redis
```

### 2. Backend Setup
```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt

# Copy and configure environment
cp .env.example .env
# Edit .env with your GEMINI_API_KEY and DATABASE_URL

# Run database migrations
alembic upgrade head

# Start backend
uvicorn backend.main:app --reload
```
Backend runs at: **http://localhost:8000**  
API docs: **http://localhost:8000/api/docs**

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at: **http://localhost:3000**

---

## 🏗️ Architecture

```
chatbot/
├── backend/                 # FastAPI backend
│   ├── api/
│   │   ├── routes/         # HTTP route handlers (thin layer)
│   │   └── deps.py         # FastAPI dependencies (auth, db)
│   ├── services/           # Business logic layer
│   │   ├── user_service.py
│   │   ├── analytics_service.py
│   │   └── physics_service.py
│   ├── repositories/       # Database query layer
│   │   └── user_repository.py
│   ├── models/             # SQLAlchemy ORM models
│   ├── schemas/            # Pydantic request/response schemas
│   ├── ai/                 # RAG pipeline and AI engine
│   ├── auth/               # JWT security utilities
│   ├── core/               # Shared utilities (limiter, logging)
│   ├── middleware/         # Auth middleware
│   └── tests/              # Pytest test suite
│
└── frontend/               # Next.js 16 frontend
    └── src/
        ├── api/            # Centralized API client layer
        ├── app/            # Next.js App Router pages
        ├── components/     # Reusable React components
        │   ├── chat/       # ChatMessage, ChatControls, ChatInput
        │   ├── shared/     # TopNav
        │   └── ui/         # Button, Card
        ├── hooks/          # Custom React hooks (useAuth, useRequireRole)
        ├── store/          # Zustand auth store
        └── types/          # Shared TypeScript types
```

---

## 🔒 Authentication

- JWT-based authentication (stored in Zustand with persistence)
- Roles: `student`, `teacher`, `admin`
- Admin accounts are provisioned via database seed / environment configuration (no default credentials).

---

## 🧪 Testing

### Backend
```bash
pytest backend/tests -v
```

### Frontend
```bash
cd frontend && npm test
```

### E2E (Playwright)
```bash
cd frontend && npx playwright test
```

---

## 🌐 Environment Variables

| Variable | Description |
|----------|-------------|
| `GEMINI_API_KEY` | Google Gemini API key |
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT secret key (change in production!) |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins |
| `REDIS_URL` | Redis connection string |

---

## 📡 Key API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login (OAuth2 form) |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/chat` | AI Physics chat (rate limited: 20/min) |
| GET | `/api/physics/chapters` | List chapters |
| GET | `/api/physics/formulas` | List formulas |
| GET | `/api/analytics/` | User analytics |
| GET | `/health` | Health check |
| GET | `/readiness` | Readiness check |

---

## 🔧 Development Notes

- **Backend pattern**: Routes → Services → Repositories
- **Frontend pattern**: API layer → React Query → Components
- **State**: Zustand for auth/UI state; React Query for server state
- **Rate limiting**: 20 requests/minute on `/api/chat` via slowapi
