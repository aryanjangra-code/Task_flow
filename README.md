# TaskFlow

TaskFlow is a user-based task management app for organizing work by status, priority, and due date. Each account sees only its own tasks, with a dashboard for progress and deadlines.

## Features

- Register, sign in, and view the current account using JWT authentication.
- Create, view, edit, filter, search, sort, paginate, and delete personal tasks.
- Track pending, in-progress, and completed work with low, medium, or high priority.
- View dashboard totals, overdue work, and tasks due today.
- Use a responsive, keyboard-accessible single-page interface with inline validation and toast messages.
- Protect task ownership, validate API input, rate-limit authentication, and return consistent JSON errors.

## Tech stack

- **Backend:** Node.js 18+, Express 4, MongoDB, Mongoose, JWT, bcryptjs, Zod, Helmet, CORS, Morgan, express-rate-limit, dotenv.
- **Frontend:** React and Vite with plain CSS Modules.
- **Testing:** Jest, Supertest, mongodb-memory-server, Vitest, and React Testing Library.

## Folder structure

```text
taskflow/
├── backend/
│   ├── src/
│   │   ├── config/       # Environment validation and MongoDB connection
│   │   ├── controllers/  # HTTP request/response handlers
│   │   ├── middleware/   # Authentication, validation, errors, rate limits
│   │   ├── models/       # Mongoose User and Task models
│   │   ├── routes/       # Auth, task, and dashboard endpoints
│   │   ├── services/     # Database queries and business logic
│   │   ├── utils/        # API errors and async handler
│   │   ├── app.js        # Express app without a listen call
│   │   └── server.js     # Database connection and HTTP startup
│   └── tests/            # Auth and task/dashboard API tests
└── frontend/
    ├── src/
    │   ├── api/          # API modules and one shared HTTP client
    │   ├── components/
    │   ├── features/
    │   │   ├── auth/
    │   │   └── tasks/
    │   ├── hooks/
    │   ├── styles/
    │   ├── App.jsx
    │   └── main.jsx
    ├── tests/
    ├── index.html
    └── vite.config.js
```

## Prerequisites

- Node.js 18 or newer and npm.
- A running MongoDB instance, local or hosted.
- A modern browser.

## Setup

1. Start MongoDB.
2. From the repository root, install and configure the backend:

   ```sh
   cd backend
   npm install
   cp .env.example .env
   ```

   On Windows Command Prompt, use `copy .env.example .env`. Set `MONGODB_URI` and replace `JWT_SECRET` with a private random value of at least 32 characters. Never commit `.env`.
3. Start the API:

   ```sh
   npm run dev
   ```

4. In a second terminal, configure and start the React frontend:

   ```sh
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```

   On Windows Command Prompt, use `copy .env.example .env`.
5. Open `http://localhost:5500`. Keep `CLIENT_ORIGIN=http://localhost:5500` and `VITE_API_BASE_URL=http://localhost:5000/api`.

The API also has a production start command, `npm start`. The backend connects to MongoDB before it starts listening.

## Environment variables

| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `PORT` | Yes | HTTP port for the API, from 1 to 65535. | `5000` |
| `MONGODB_URI` | Yes | MongoDB connection URI. | `mongodb://127.0.0.1:27017/taskflow` |
| `JWT_SECRET` | Yes | Private signing secret, at least 32 characters. | Set a private random value |
| `JWT_EXPIRES_IN` | Yes | Token lifetime in a jsonwebtoken duration format. | `1d` |
| `CLIENT_ORIGIN` | Yes | Exact frontend origin allowed by CORS; no wildcard. | `http://localhost:5500` |
| `NODE_ENV` | Yes | Runtime mode: `development`, `test`, or `production`. | `development` |

## Run and test commands

Run backend commands from `backend/`:

| Command | Purpose |
| --- | --- |
| `npm install` | Install the backend and test dependencies. |
| `npm run dev` | Start the API with nodemon. |
| `npm start` | Start the API. |
| `npm test` | Run the Jest/Supertest suite with mongodb-memory-server. |

Run frontend commands from `frontend/`:

| Command | Purpose |
| --- | --- |
| `npm install` | Install React, Vite, lint, and test dependencies. |
| `npm run dev` | Start Vite on `http://localhost:5500`. |
| `npm run build` | Create a production build. |
| `npm run lint` | Run ESLint. |
| `npm test` | Run Vitest and React Testing Library tests. |

The API health check is `GET http://localhost:5000/api/health`.

## Remove the old text index

The Task schema no longer declares the unused text index. Existing MongoDB databases may still contain it. From MongoDB Shell or Atlas Data Explorer:

```javascript
db.tasks.dropIndex("title_text_description_text");
```

If it was given a different name, list indexes with `db.tasks.getIndexes()` and drop the matching title/description text index by name.

## Deployment

1. Create a MongoDB Atlas cluster and database user, then add `0.0.0.0/0` only if your Render configuration requires it.
2. Deploy `backend/` to Render as a Web Service. Set every backend environment variable, use `NODE_ENV=production`, and set `CLIENT_ORIGIN` to the Netlify site origin.
3. Build `frontend/` and deploy it to Netlify. Set `VITE_API_BASE_URL=https://<render-service>.onrender.com/api`.
4. Build command: `npm run build`. Publish directory: `dist`.
5. Use the Netlify HTTPS URL as the exact `CLIENT_ORIGIN`; redeploy both services after changing origins.

## API reference

All API responses are JSON except `DELETE /api/tasks/:id`, which succeeds with an empty `204 No Content` response. Protected endpoints require:

```http
Authorization: Bearer <token>
```

Validation errors return `400`; errors use the shape `{"success":false,"message":"...","errors":[{"field":"...","message":"..."}]}` when field details are available.

### Authentication

#### `POST /api/auth/register`

- **Auth:** None.
- **Request body:**

  ```json
  {
    "name": "Alex Student",
    "email": "alex@example.com",
    "password": "student123"
  }
  ```

- **Example response (`201`):**

  ```json
  {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "name": "Alex Student",
      "email": "alex@example.com"
    },
    "token": "<signed-jwt>"
  }
  ```

- **Status codes:** `201` created, `400` invalid input, `409` email already registered, `429` rate limit exceeded.

#### `POST /api/auth/login`

- **Auth:** None.
- **Request body:** `{"email":"alex@example.com","password":"student123"}`.
- **Example response (`200`):** Same user-and-token shape as registration.
- **Status codes:** `200` signed in, `400` invalid input, `401` invalid email or password, `429` rate limit exceeded.

#### `GET /api/auth/me`

- **Auth:** Bearer token.
- **Request body:** None.
- **Example response (`200`):** `{"user":{"id":"507f1f77bcf86cd799439011","name":"Alex Student","email":"alex@example.com"}}`.
- **Status codes:** `200` current user, `401` missing/invalid token or deleted account.

### Tasks

#### `GET /api/tasks`

- **Auth:** Bearer token.
- **Request body:** None. Optional query parameters: `status` (`pending`, `in_progress`, `completed`), `priority` (`low`, `medium`, `high`), `search` (title or description, case-insensitive), `sortBy` (`createdAt`, `dueDate`, `priority`, `title`), `order` (`asc`, `desc`), `page` (default `1`), `limit` (default `10`, maximum `50`).
- **Example response (`200`):**

  ```json
  {
    "data": [
      {
        "id": "507f1f77bcf86cd799439012",
        "title": "Prepare interview",
        "description": "Review API design",
        "status": "pending",
        "priority": "high",
        "dueDate": null,
        "createdAt": "2026-01-15T10:00:00.000Z",
        "updatedAt": "2026-01-15T10:00:00.000Z"
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
  }
  ```

- **Status codes:** `200` results, `400` invalid query, `401` missing/invalid token.

#### `POST /api/tasks`

- **Auth:** Bearer token.
- **Request body:** `title` is required; `description`, `status`, `priority`, and `dueDate` are optional. Defaults are empty description, `pending`, and `medium`. A date-only due date (`YYYY-MM-DD`) is stored as the end of that day in UTC; an ISO datetime is kept as supplied. Dashboard due-today boundaries use UTC.

  ```json
  {
    "title": "Prepare interview",
    "description": "Review API design",
    "status": "pending",
    "priority": "high",
    "dueDate": "2026-01-20"
  }
  ```

- **Example response (`201`):** `{"task":{"id":"507f1f77bcf86cd799439012","title":"Prepare interview","description":"Review API design","status":"pending","priority":"high","dueDate":"2026-01-20T23:59:59.999Z","createdAt":"2026-01-15T10:00:00.000Z","updatedAt":"2026-01-15T10:00:00.000Z"}}`.
- **Status codes:** `201` created, `400` invalid/unknown fields, `401` missing/invalid token.

#### `GET /api/tasks/:id`

- **Auth:** Bearer token.
- **Request body:** None. Replace `:id` with the task's 24-character MongoDB ObjectId.
- **Example response (`200`):** `{"task":{"id":"507f1f77bcf86cd799439012","title":"Prepare interview","description":"","status":"pending","priority":"medium","dueDate":null,"createdAt":"2026-01-15T10:00:00.000Z","updatedAt":"2026-01-15T10:00:00.000Z"}}`.
- **Status codes:** `200` found, `400` invalid ID, `401` missing/invalid token, `404` not found or not owned by the account.

#### `PATCH /api/tasks/:id`

- **Auth:** Bearer token.
- **Request body:** A non-empty subset of the fields accepted by `POST /api/tasks`. Unknown fields are rejected. Set `dueDate` to `null` to clear it.
- **Example request body:** `{"status":"completed"}`.
- **Example response (`200`):** `{"task":{"id":"507f1f77bcf86cd799439012","title":"Prepare interview","description":"","status":"completed","priority":"medium","dueDate":null,"createdAt":"2026-01-15T10:00:00.000Z","updatedAt":"2026-01-15T10:10:00.000Z"}}`.
- **Status codes:** `200` updated, `400` invalid ID/body, `401` missing/invalid token, `404` not found or not owned by the account.

#### `DELETE /api/tasks/:id`

- **Auth:** Bearer token.
- **Request body:** None.
- **Example response (`204`):** Empty response body.
- **Status codes:** `204` deleted, `400` invalid ID, `401` missing/invalid token, `404` not found or not owned by the account.

### Dashboard

#### `GET /api/dashboard/summary`

- **Auth:** Bearer token.
- **Request body:** None.
- **Example response (`200`):**

  ```json
  {
    "total": 12,
    "pending": 5,
    "in_progress": 3,
    "completed": 4,
    "overdue": 2,
    "dueToday": 1
  }
  ```

- **Status codes:** `200` summary, `401` missing/invalid token.

### Health

#### `GET /api/health`

- **Auth:** None.
- **Request body:** None.
- **Example response (`200`):** `{"status":"ok"}`.
- **Status codes:** `200` API process is responding.

## Screenshots

TBD

## Live demo

TBD
