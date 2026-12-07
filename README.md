# AVENOUR — Your Life. Your Body. Your Digital Twin.

An AI-powered Human Digital Twin web application built for the BODYVERSE fitness challenge. AVENOUR connects self-reported daily lifestyle habits with educational human body-system modeling, historical trend tracking, and contextual Gemini AI explanations.

> **Educational Scope Notice:** AVENOUR provides general physiological education based on user-logged lifestyle records and baseline profile information. It does not directly measure internal organs, fabricate missing metrics, or perform medical diagnoses.

## Tech Stack

- **Frontend:** React, Vite, JavaScript, Tailwind CSS, React Router, Axios, React Icons (`react-icons`)
- **Backend:** Python, FastAPI, Pydantic, Uvicorn
- **Database:** MongoDB with PyMongo
- **AI:** Google Gemini API via the official `google-genai` Python SDK (backend-only)

## Project Structure

- `frontend/` — React + Vite SPA (`http://localhost:5173`)
- `backend/` — FastAPI + PyMongo + Gemini API (`http://localhost:8000`, Swagger UI at `http://localhost:8000/docs`)

## Environment Setup

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure:

```env
MONGODB_URI=mongodb://localhost:27017
MONGODB_DATABASE=avenour
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
FRONTEND_URL=http://localhost:5173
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
cd backend
.\.venv\Scripts\python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 3. Start Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm run dev
```
