# DeFi Trading Lab

A modular cryptocurrency paper-trading, portfolio accounting, and quantitative analytics platform.

## Repository Structure

```text
defi-trading-lab/
├── apps/
│   ├── web/             # Next.js + React + TypeScript + Tailwind CSS
│   ├── api/             # Node.js + NestJS + Prisma ORM (PostgreSQL)
│   └── quant-service/   # Python + FastAPI + Pandas + NumPy
├── packages/
│   └── shared/          # Shared types/contracts (added as modules grow)
├── infrastructure/
│   └── docker/          # Service Dockerfiles
├── docs/                # Architecture & trading notes
├── scripts/             # Utility scripts
├── .env.example         # Environment variable template
└── docker-compose.yml   # Local PostgreSQL + optional containerized services
```

## Local Development Setup

### 1. Environment Variables
```bash
cp .env.example .env
```

### 2. Start PostgreSQL with Docker Compose
```bash
docker compose up -d postgres
```

### 3. Node.js API (`apps/api`)
```bash
cd apps/api
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```
- Health check: `http://localhost:4000/health`
- Swagger docs: `http://localhost:4000/api/docs`

### 4. Python Quant Service (`apps/quant-service`)
```bash
cd apps/quant-service
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- Health check: `http://localhost:8000/health`
- Tests: `pytest`

### 5. Next.js Frontend (`apps/web`)
```bash
cd apps/web
npm install
npm run dev
```
- App URL: `http://localhost:3000`
- Health check: `http://localhost:3000/api/health`
