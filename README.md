# AI LMS

A production-oriented AI-powered Learning Management System (LMS) where instructors upload PDF/DOCX learning materials, generate and approve AI-assisted quiz questions, and students enroll in courses, attempt quizzes, and track their performance.

> **Current Status:** Phase 1 — Project Foundation

## Technology Stack

- **Frontend:** React, Vite, JavaScript (ES Modules), Tailwind CSS
- **Backend:** Node.js, Express.js (ES Modules)
- **Database:** MongoDB, Mongoose

## Folder Structure

```text
lms/
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js
│   │   │   └── db.js
│   │   ├── models/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── services/
│   │   │   ├── extractService.js
│   │   │   ├── chunkService.js
│   │   │   ├── aiService.js
│   │   │   ├── validatorService.js
│   │   │   ├── gradingService.js
│   │   │   └── shuffleService.js
│   │   ├── app.js
│   │   └── server.js
│   ├── security-tests/
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── client/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── instructor/
│   │   │   ├── student/
│   │   │   └── auth/
│   │   ├── components/
│   │   └── api/
│   └── package.json
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Installation

1. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```

2. Install frontend dependencies:
   ```bash
   cd client
   npm install
   ```

## Environment Configuration

Copy `server/.env.example` to `server/.env` and adjust values as needed:

```bash
cp server/.env.example server/.env
```

Variables in `server/.env`:
- `PORT` — Backend server port (default: `5000`)
- `MONGODB_URI` — MongoDB connection string (default: `mongodb://127.0.0.1:27017/ai_lms`)
- `CLIENT_URL` — Allowed CORS origin for the frontend (default: `http://localhost:5173`)
- `NODE_ENV` — Runtime environment (`development`, `production`, `test`)

## Database Setup (MongoDB)

You can use any of the following options:
- **Local MongoDB:** Ensure `mongod` is running locally on port `27017`.
- **Docker (optional):** Start a local MongoDB container from the project root:
  ```bash
  docker compose up -d
  ```
- **MongoDB Atlas:** Set `MONGODB_URI` in `server/.env` to your Atlas connection string.

## Running the Application

Start the backend (from `server/`):
```bash
npm run dev
```

Start the frontend (from `client/`):
```bash
npm run dev
```

## Testing the Health Endpoint

With the backend running, test `GET /api/health`:

```bash
curl -i http://localhost:5000/api/health
```

- Returns **HTTP 200** when the server and MongoDB are connected.
- Returns **HTTP 503** when MongoDB is disconnected.




mongodb+srv://learnova_demo_user:MLyTT2TUlLGbXOPl@cluster0.onzkcoz.mongodb.net/learnova_demo?retryWrites=true&w=majority