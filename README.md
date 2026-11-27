# Taskflow — Task Manager

Taskflow is a full-stack task management application. Users can create an account, sign in, and manage their own tasks.

## Features

- User registration and sign-in with email and password
- Password hashing with bcrypt
- Create, view, update, complete, and delete tasks
- Search, status filtering, sorting, and pagination
- Per-user task access: users can only see and modify their own tasks
- Responsive React interface

## Tech Stack

| Layer      | Technologies                  |
| ---------- | ----------------------------- |
| Frontend   | React, Vite, TypeScript       |
| Backend    | Node.js, Express              |
| Database   | PostgreSQL, Prisma            |
| Auth       | Auth.js (Credentials), bcrypt |
| Validation | Zod                           |

## Project Structure

```text
.
├── client/              # React + Vite frontend
├── server/              # Express API
│   └── prisma/
│       └── schema.prisma
├── .env.example
└── package.json         # Root scripts (runs client and server together)
```

## Requirements

- Node.js and npm
- PostgreSQL

> Minimum supported versions have not been verified yet.

## Setup

1. Install dependencies from the project root:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

3. Fill in the variables in `.env` (see the Environment Variables section below).

4. Apply the database migrations (this also generates Prisma Client):

   ```bash
   npx prisma migrate dev --schema server/prisma/schema.prisma
   ```

5. Start the client and API:

   ```bash
   npm run dev
   ```

Once running:

- Frontend: http://localhost:5173
- API: http://localhost:3000

## Environment Variables

All variables live in `.env` at the project root. Use `.env.example` as a template. **Never commit `.env`.**

| Variable       | Required | Description                                                                                   |
| -------------- | -------- | --------------------------------------------------------------------------------------------- |
| `DATABASE_URL` | Yes      | PostgreSQL connection string, e.g. `postgresql://user:password@localhost:5432/taskflow`        |
| `AUTH_SECRET`  | Yes      | Random secret used by Auth.js to sign sessions. Generate one with `openssl rand -base64 32`.  |

## API

Base URL: `http://localhost:3000`

### Authentication

| Method | Endpoint             | Description                                     |
| ------ | -------------------- | ----------------------------------------------- |
| POST   | `/api/auth/register` | Create an account                               |
| —      | `/auth/*`            | Auth.js sign-in, sign-out, and session endpoints |

### Tasks

All task endpoints require a valid session. Requests without one return `401 Unauthorized`. Requests for a task that does not exist or belongs to another user return `404 Not Found`.

| Method | Endpoint         | Description                          |
| ------ | ---------------- | ------------------------------------ |
| GET    | `/api/items`     | List the signed-in user's tasks      |
| GET    | `/api/items/:id` | Get a single task                    |
| POST   | `/api/items`     | Create a task                        |
| PATCH  | `/api/items/:id` | Update a task (including completing it) |
| DELETE | `/api/items/:id` | Delete a task                        |

#### Query parameters for `GET /api/items`

| Parameter | Type   | Default     | Description                                          |
| --------- | ------ | ----------- | ---------------------------------------------------- |
| `search`  | string | —           | Search text matched against task title and description |
| `status`  | string | —           | Filter by status: `PENDING` or `COMPLETED`           |
| `sort`    | string | `createdAt` | Field to sort by                                     |
| `order`   | string | `desc`      | Sort direction: `asc` or `desc`                      |
| `page`    | number | `1`         | Page number                                          |
| `limit`   | number | `20`        | Tasks per page                                       |

Example:

```http
GET /api/items?search=report&status=PENDING&sort=createdAt&order=desc&page=1&limit=20
```

Invalid request bodies are rejected by Zod with `400 Bad Request`.