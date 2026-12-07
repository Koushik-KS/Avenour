# AVENOUR — Your Life. Your Body. Your Digital Twin.

An AI-powered lifestyle intelligence and interactive 3D Human Digital Twin platform built with React, Three.js / React Three Fiber, FastAPI, MongoDB, and Google Gemini.

> **Educational & Privacy Notice:** AVENOUR maps your authenticated, self-reported lifestyle and body baseline records to general physiological education. It does not directly measure internal organs, fabricate missing metrics, or perform medical diagnoses.

## Tech Stack

- **Frontend:** React 18, Vite, JavaScript (JSX), Tailwind CSS, React Router DOM, Axios, React Icons (`react-icons`), Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei`
- **Backend:** Python, FastAPI, Uvicorn, Pydantic, PyJWT, bcrypt
- **Database:** MongoDB with PyMongo (strictly user-scoped collections)
- **AI:** Google Gemini API via the official `google-genai` Python SDK (backend-only)

## Core Features

- **JWT Authentication & Data Isolation:** Sign Up, Sign In, Sign Out, Change Password, Account Deletion, HttpOnly cookie + Bearer JWT verification, protected routes, and user-scoped MongoDB queries.
- **Dashboard:** Personalized lifestyle summary, nutrition overview, activity and movement, sleep and recovery, body-system connectivity, period trend charts, and AI-generated insights from actual user data.
- **Lifestyle Integration:** Timestamped category-based tracking (Nutrition & Meals, Physical Activity, Movement & Sitting, Sleep & Recovery, Hydration, Wellness & Habits) with full MongoDB CRUD.
- **3D Human Digital Twin:** Interactive anatomical 3D human body built with Three.js and React Three Fiber featuring rotation, zoom, camera presets, X-ray mode, clickable anatomical regions, and 8-system overlays linked to real user data.
- **8 Body Systems:** Educational exploration across Cardiovascular, Respiratory, Digestive, Nervous, Musculoskeletal, Endocrine, Immune, and Integumentary systems.
- **Persistent AI Assistant:** Dedicated AI Assistant page and contextual floating assistant backed by MongoDB conversation history (`ai_conversations`) and Google Gemini.
- **Profile Management:** Personal info, body baseline, lifestyle baseline, measurement units, AI privacy preferences, password change, and account deletion.

## Environment Setup

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```env
MONGODB_URI=mongodb://localhost:27017
MONGODB_DATABASE=avenour
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
FRONTEND_URL=http://localhost:5173
JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRE_MINUTES=60
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000
```

## Running Locally

### 1. Start MongoDB
Ensure MongoDB is running on `mongodb://localhost:27017`.

### 2. Start Backend (`http://localhost:8000`)
```powershell
cd D:\Test\Avenour\backend
.\.venv\Scripts\python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 3. Start Frontend (`http://localhost:5173`)
```powershell
cd D:\Test\Avenour\frontend
npm run dev
```
