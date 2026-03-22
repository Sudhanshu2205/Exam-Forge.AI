# ExamForge AI

ExamForge AI is a web app that helps a teacher create an assessment, ask AI to generate a structured question paper, and view the final output in a clean exam-style layout.

The project was built for the VedaAI Full Stack Engineering Assignment.

## What This System Does

A teacher can:

- create an assignment
- upload source material such as notes, text, PDF, or DOCX
- choose question types, marks, due date, and instructions
- generate a question paper using AI
- see live progress while the paper is being created
- open the final paper in a structured exam format

The current project also includes a student attempt mode and an answer evaluation flow as extra work beyond the basic assignment.

## In Simple Words: How The System Works

Think of the system as 4 parts working together:

### 1. Frontend

This is the website the teacher sees.

It is responsible for:

- showing the dashboard
- collecting assignment details
- sending the assignment to the backend
- listening for live updates
- showing the final generated paper

### 2. Backend API

This is the main server.

It is responsible for:

- receiving form data from the frontend
- validating the request
- storing the assignment in MongoDB
- sending a job to the queue
- returning saved results to the frontend

### 3. Queue + Worker

Question generation runs in the background instead of blocking the user.

This part is responsible for:

- picking up generation jobs from BullMQ
- building a structured prompt
- calling the AI model
- saving the final parsed paper
- notifying the frontend that the status has changed

### 4. Database + Redis

- MongoDB stores assignments and generated outputs
- Redis is used for job state and queue communication

## Technology Used And Why

### Frontend

- Next.js: builds the web app pages and UI
- TypeScript: makes frontend code safer and easier to maintain
- Zustand: stores assignment state and live status in the UI
- WebSocket: sends real-time generation updates to the browser

### Backend

- Node.js + Express: handles API requests
- TypeScript: keeps backend contracts and logic safer
- MongoDB: stores assignment data and generated question papers
- Redis: supports queue state and real-time processing
- BullMQ: runs background jobs for paper generation

### AI

- OpenRouter-compatible model access
- structured prompt building
- structured JSON parsing before rendering

## End-To-End Flow

1. Teacher fills the assignment form in the frontend.
2. Frontend sends the assignment to the backend.
3. Backend validates the request and saves it to MongoDB.
4. Backend adds a generation job to BullMQ.
5. Worker picks up the job.
6. Worker prepares a structured AI prompt.
7. AI returns question paper data in JSON form.
8. Worker saves the final result in MongoDB.
9. Backend sends live updates through WebSocket.
10. Frontend shows the final question paper.

## Project Structure

- `frontend/` - Next.js website
- `backend/` - Express API and WebSocket server
- `worker/` - background AI generation worker
- `shared/` - shared types

## Features Currently Available

### Core Assignment Features

- assignment creation form
- optional file upload
- due date
- question types
- number of questions
- total marks
- additional instructions
- validation for missing and invalid values
- Zustand state management
- WebSocket live updates
- structured question paper output
- MongoDB storage
- Redis + BullMQ job processing

### Output Page Features

- student info section
- grouped sections such as Section A and Section B
- question text
- difficulty badges
- marks display
- answer writing space for non-MCQ questions
- responsive layout

### Extra Features Added

- dashboard with recent assignments
- attempt mode
- answer evaluation flow
- topic-based auto question generation
- optional web research enrichment

## Features Still Missing Or Only Partial

These are the main gaps if you compare the project strictly against the assignment brief:

- PDF export is not implemented yet
- regenerate action bar is not implemented yet
- file upload support is better than the original base, but scanned PDFs still need OCR for strong extraction
- Figma match is not final-polish complete
- README was previously too technical and too short, which is fixed now

## How To Run The Project

### 1. Install dependencies

```bash
npm install
```

### 2. Start MongoDB and Redis

```bash
docker-compose up -d
```

### 3. Create your `.env`

Copy `.env.example` into `.env` and fill in the required values.

Important:

- if `OPENROUTER_API_KEY` is empty, the app will use fallback generation instead of live AI generation
- for real AI-generated questions, you must set a real model key

### 4. Start the app

If PowerShell blocks `npm`, use `npm.cmd` instead.

Frontend:

```bash
npm run dev:frontend
```

Backend:

```bash
npm run dev:backend
```

Worker:

```bash
npm run dev:worker
```

Windows fallback:

```bash
npm.cmd run dev:frontend
npm.cmd run dev:backend
npm.cmd run dev:worker
```

## Environment Variables

The project expects values like these:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
NEXT_PUBLIC_WS_URL=ws://localhost:5000/ws

PORT=5000
CLIENT_URL=http://localhost:3000
MONGO_URI=mongodb://localhost:27017/examforge
REDIS_URL=redis://127.0.0.1:6379

BACKEND_INTERNAL_URL=http://localhost:5000/internal/status
OPENROUTER_API_KEY=
OPENROUTER_MODEL=openai/gpt-4o-mini
```

## Recommended Demo Story

If you want to present this project clearly:

1. open the dashboard
2. create a new assignment
3. add a topic or source file
4. generate the paper
5. show live progress
6. open the final question paper
7. switch to attempt mode
8. submit answers and show evaluation

## Suggested Next Improvements

- add PDF export using a proper PDF generation library
- add regenerate section support
- improve Figma-level polish
- add OCR for scanned PDF inputs
- add tests for backend, worker, and UI flow
