# FresherAI — AI Interview & Career Preparation Platform

FresherAI is a full-stack, microservices-based AI career preparation platform built for freshers and job seekers. It combines **Google authentication**, **ATS resume scoring**, an **ATS-friendly resume builder**, **AI-powered mock interviews (technical & HR)** with live code editing, **personalized learning roadmaps** with YouTube resources, and a **coin-based billing system** powered by Razorpay.

---

## Features

- **Google Authentication & Sessions** — Firebase Google Sign-In on the client verified with `firebase-admin` on the Auth Service, backed by `HttpOnly` session cookies stored in Redis (7-day TTL).
- **Performance Dashboard** — Tracks total interviews, questions solved, completed sessions, average score, and skill-wise radar charts for Technical and HR interviews using Recharts.
- **ATS Resume Scorer** — Upload a PDF resume (parsed via `pdf-parse` + `multer`). A Groq-hosted LLM (`openai/gpt-oss-20b` via LangChain) extracts structured details and returns an ATS score (0–100), strengths, weaknesses, missing skills, suggested role, and actionable recommendations. Results are stored in MongoDB and cached in Redis.
- **ATS Resume Builder** — Step-by-step form with live ATS template preview and one-click PDF export using `react-to-print`.
- **AI Mock Interviews** — LangGraph-orchestrated Technical and HR interviews with optional resume context, an integrated Monaco Code Editor (`@monaco-editor/react`), countdown timer, per-answer feedback, and a final performance report.
- **Personalized Roadmap Generator** — LangGraph workflow that generates a structured preparation roadmap based on target role, target package, and optional uploaded resume, enriched with YouTube Data API resources. Includes history of previously generated roadmaps.
- **Interview Coin System & Billing** — New users start with **150 free Interview Coins**. Actions deduct coins, and additional coins can be purchased via Razorpay.

---

## Architecture

```mermaid
flowchart LR
    Client["Frontend<br/>React + Vite (:5173)"] -->|Credentials + Cookies| Gateway["API Gateway<br/>Express (:8000)"]

    Gateway -->|/api/auth| Auth["Auth Service<br/>(:8001)"]
    Gateway -->|/api/resume| Resume["Resume Service<br/>(:8002)"]
    Gateway -->|/api/interview| Interview["Interview Service<br/>(:8003)"]
    Gateway -->|/api/roadmap| Roadmap["Roadmap Service<br/>(:8004)"]
    Gateway -->|/api/billing| Billing["Billing Service<br/>(:8005)"]

    Auth --> Redis[("Redis (:6379)<br/>Sessions & Cache")]
    Gateway --> Redis
    Resume --> Redis
    Interview --> Redis
    Roadmap --> Redis

    Auth --> Mongo[("MongoDB")]
    Resume --> Mongo
    Interview --> Mongo
    Roadmap --> Mongo
    Billing --> Mongo

    Client -.->|Google Sign-In| Firebase["Firebase Auth"]
    Auth -.->|verifyIdToken| Firebase
    Resume -.-> Groq["Groq LLM"]
    Interview -.-> Groq
    Roadmap -.-> Groq
    Roadmap -.-> YouTube["YouTube Data API"]
    Billing -.-> Razorpay["Razorpay"]
```

All protected routes (`/api/resume`, `/api/interview`, `/api/roadmap`, `/api/billing`, `/api/me`) pass through the Gateway's `isAuth` middleware, which validates the Redis session cookie and forwards the authenticated user ID to downstream microservices via the `x-user-id` header.

---

## Tech Stack

### Frontend
- **React 19** + **Vite 8** + **React Router 7**
- **Redux Toolkit** + **React Redux**
- **Tailwind CSS v4** + **Motion** (animations)
- **Axios** (with credentials)
- **Firebase** (Google Authentication)
- **Recharts** & **react-circular-progressbar** (analytics & score visualizations)
- **Monaco Editor** (`@monaco-editor/react`)
- **react-to-print** (PDF export)

### Backend
- **Node.js** (ES Modules) + **Express 5**
- **express-http-proxy**, **cors**, **cookie-parser**, **morgan** (API Gateway)
- **MongoDB** + **Mongoose 9**
- **Redis** (`ioredis`) — shared client at `backend/shared/redis/redis.js`
- **Firebase Admin SDK** (`firebase-admin`)
- **LangChain** (`@langchain/core`, `@langchain/groq`) + **LangGraph** (`@langchain/langgraph`)
- **Groq LLM** (`openai/gpt-oss-20b`)
- **Multer** + **pdf-parse** (PDF upload & text extraction)
- **Razorpay** (payments)
- **Docker Compose** (local Redis)

---

## Project Structure

```text
2.fresherAI/
├── Readme.md
├── frontend/                     # React + Vite web app (port 5173)
│   ├── src/
│   │   ├── apis/                 # API client helpers (user, resume, interview)
│   │   ├── components/           # Reusable UI (Sidebar, LoginModel, interview/, resume/, roadmap/)
│   │   ├── pages/                # Home, Dashboard, Scorer, ResumeBuilder, Interview*, Roadmap, Billing
│   │   ├── redux/                # Redux store & resume slice
│   │   └── utils/                # Axios instance & Firebase config
│   ├── .env
│   └── package.json
└── backend/
    ├── docker-compose.yml        # Redis container (port 6379)
    ├── shared/redis/redis.js     # Shared ioredis client
    ├── gateway/                  # API Gateway (port 8000)
    └── services/
        ├── auth/                 # Auth & coin management (port 8001)
        ├── resume/               # PDF parsing & ATS scoring (port 8002)
        ├── interview/            # LangGraph mock interviews (port 8003)
        ├── roadmap/              # LangGraph roadmap + YouTube resources (port 8004)
        └── billing/              # Razorpay orders & verification (port 8005)
```

---

## Coin System

### Usage Costs
| Action | Endpoint | Coins |
| --- | --- | --- |
| Resume Scorer | `POST /api/auth/use-coins` (`resume-scorer`) | 10 |
| Download Resume PDF | `POST /api/auth/use-coins` (`download-pdf`) | 10 |
| Generate Roadmap | `POST /api/auth/use-coins` (`roadmap-builder`) | 20 |
| Start AI Interview | `POST /api/auth/use-coins` (`start-interview`) | 50 |

### Plans
| Plan | Price | Coins |
| --- | --- | --- |
| Free | Free | 150 (default on signup) |
| Starter | ₹199 | 300 |

---

## API Overview (via Gateway `http://localhost:8000`)

| Service | Method & Path | Description |
| --- | --- | --- |
| **Gateway** | `GET /` | Health check |
| **Gateway** | `GET /api/me` | Get current authenticated user (protected) |
| **Auth** | `POST /api/auth/login` | Verify Firebase ID token, create Redis session & cookie |
| **Auth** | `GET /api/auth/logout` | Delete Redis session & clear cookie |
| **Auth** | `POST /api/auth/use-coins` | Deduct interview coins for an action |
| **Auth** | `POST /api/auth/add-coins` | Add purchased interview coins |
| **Resume** | `POST /api/resume/upload` | Upload PDF (`resume` field) & analyze with LLM |
| **Resume** | `GET /api/resume/get-resume` | Fetch saved resume (Redis cache / MongoDB) |
| **Interview** | `POST /api/interview/start` | Start a new Technical or HR interview session |
| **Interview** | `POST /api/interview/answer` | Submit an answer & get AI feedback / next question |
| **Interview** | `GET /api/interview/all` | List all interviews for the user |
| **Interview** | `GET /api/interview/:id` | Get a specific interview / report |
| **Roadmap** | `POST /api/roadmap/generate` | Generate a personalized learning roadmap |
| **Roadmap** | `GET /api/roadmap/all` | List all saved roadmaps for the user |
| **Roadmap** | `GET /api/roadmap/:id` | Get a specific roadmap by ID |
| **Billing** | `POST /api/billing/create` | Create a Razorpay order |
| **Billing** | `POST /api/billing/verify` | Verify a Razorpay payment signature |

---

## Prerequisites

- **Node.js** (v20+ recommended; uses ES modules and `import ... with { type: "json" }`)
- **Docker** (to run Redis locally via `docker-compose.yml`), or a local/hosted Redis instance
- **MongoDB** database (local or MongoDB Atlas)
- **Firebase project** with Google Sign-In enabled + a **Service Account JSON key**
- **Groq API key**
- **YouTube Data API v3 key**
- **Razorpay** key ID & key secret (for billing)

---

## Environment Variables

Create the following `.env` files with your own credentials (never commit `.env` files or service account keys):

### `frontend/.env`
```env
VITE_FIREBASE_APIKEY=<your_firebase_web_api_key>
VITE_RAZORPAY_KEY_ID=<your_razorpay_key_id>
VITE_BACKEND_URL=http://localhost:8000
```

### `backend/gateway/.env`
```env
PORT=8000
REDIS_URL=redis://localhost:6379
AUTH_SERVICE_URL=http://localhost:8001
RESUME_SERVICE_URL=http://localhost:8002
INTERVIEW_SERVICE_URL=http://localhost:8003
ROADMAP_SERVICE_URL=http://localhost:8004
BILLING_SERVICE_URL=http://localhost:8005
FRONTEND_URL=http://localhost:5173
```

### `backend/services/auth/.env`
```env
PORT=8001
MONGODB_URL=<your_mongodb_connection_string>
REDIS_URL=redis://localhost:6379
```
Also place your Firebase Admin SDK key at:
```text
backend/services/auth/serviceAccountKey.json
```
*(This file is already listed in `backend/.gitignore`.)*

### `backend/services/resume/.env`
```env
PORT=8002
MONGODB_URL=<your_mongodb_connection_string>
REDIS_URL=redis://localhost:6379
GROQ_API_KEY=<your_groq_api_key>
```

### `backend/services/interview/.env`
```env
PORT=8003
MONGODB_URL=<your_mongodb_connection_string>
REDIS_URL=redis://localhost:6379
GROQ_API_KEY=<your_groq_api_key>
```

### `backend/services/roadmap/.env`
```env
PORT=8004
MONGODB_URL=<your_mongodb_connection_string>
REDIS_URL=redis://localhost:6379
GROQ_API_KEY=<your_groq_api_key>
YOUTUBE_API_KEY=<your_youtube_data_api_key>
```

### `backend/services/billing/.env`
```env
PORT=8005
MONGODB_URL=<your_mongodb_connection_string>
RAZORPAY_KEY_ID=<your_razorpay_key_id>
RAZORPAY_KEY_SECRET=<your_razorpay_key_secret>
```

---

## Getting Started (Local Development)

### 1. Start Redis
```bash
cd backend
docker compose up -d
```

### 2. Install Dependencies
Install packages in the shared backend root, gateway, each microservice, and frontend:
```bash
# Shared backend dependencies (ioredis)
cd backend && npm install

# Gateway & microservices
cd gateway && npm install
cd ../services/auth && npm install
cd ../resume && npm install
cd ../interview && npm install
cd ../roadmap && npm install
cd ../billing && npm install

# Frontend
cd ../../../frontend && npm install
```

### 3. Start All Services
Run each command in its own terminal tab/window:

```bash
# Terminal 1 — API Gateway (8000)
cd backend/gateway && npm run dev

# Terminal 2 — Auth Service (8001)
cd backend/services/auth && npm run dev

# Terminal 3 — Resume Service (8002)
cd backend/services/resume && npm run dev

# Terminal 4 — Interview Service (8003)
cd backend/services/interview && npm run dev

# Terminal 5 — Roadmap Service (8004)
cd backend/services/roadmap && npm run dev

# Terminal 6 — Billing Service (8005)
cd backend/services/billing && npm run dev

# Terminal 7 — Frontend (5173)
cd frontend && npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Available Frontend Scripts

From `frontend/`:
- `npm run dev` — Start Vite dev server
- `npm run build` — Build for production
- `npm run preview` — Preview production build
- `npm run lint` — Run ESLint

---

## Notes

- **Security:** Keep all `.env` files and `backend/services/auth/serviceAccountKey.json` out of version control (already ignored in `.gitignore`).
- **Cookies in Local Dev:** The Auth Service automatically uses `secure: false` and `sameSite: "lax"` over local `http://localhost` (working across Chrome, Safari, Firefox, and Edge), and switches to `secure: true` and `sameSite: "none"` in production / HTTPS environments.
- **Docker:** Each backend gateway and microservice includes a `Dockerfile` for containerized deployment.
