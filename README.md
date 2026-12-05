# Taskflow — Task Manager

Taskflow is a full-stack task manager. Users can register with an email and password, sign in, and manage tasks that belong to their account.

## Features

- Account registration and sign-in with Auth.js Credentials
- Password hashing with bcryptjs
- Create, list, view, update, complete, and delete tasks through the API
- Search task titles and descriptions, filter by status, sort, and paginate task results
- Session-protected task routes with per-user ownership
- Responsive React interface with task creation, completion, deletion, search, status filters, sorting, and pagination
- Per-user categories stored as related records, with each task linked to a category

> The interface includes a task list, task detail pages, and a form to create and edit tasks.

## Tech stack

| Layer          | Technologies                                        |
| -------------- | --------------------------------------------------- |
| Frontend       | React, Vite, TypeScript                             |
| Backend        | Node.js, Express, TypeScript                        |
| Database       | PostgreSQL with Prisma ORM                          |
| Authentication | Auth.js for Express, Credentials provider, bcryptjs |
| Validation     | Zod                                                 |

## Project structure

```text
.
├── client/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx
│       ├── AuthPage.tsx
│       ├── TaskPage.tsx
│       ├── main.tsx
│       └── styles.css
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── tests/
│   │   ├── api.test.ts
│   │   ├── ownership.test.ts
│   │   └── validation.test.ts
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── app.ts
│       ├── controllers/
│       │   ├── auth.controller.ts
│       │   └── task.controller.ts
│       ├── middleware/
│       │   ├── error-handler.ts
│       │   └── require-user.ts
│       ├── routes/
│       │   ├── auth.routes.ts
│       │   └── task.routes.ts
│       ├── services/
│       │   ├── auth.service.ts
│       │   └── task.service.ts
│       ├── auth.ts
│       └── index.ts
├── .github/
│   └── workflows/
│       └── ci.yml
├── .env.example
├── .gitignore
├── .prettierignore
├── .prettierrc.json
├── eslint.config.mjs
├── package-lock.json
└── package.json
```

## Demo

[Taskflow in Render](https://taskflow-app-avxk.onrender.com)

## Requirements

- Node.js 24 or later
- npm
- PostgreSQL

## Setup on Ubuntu or WSL

Run these commands from the project root. PostgreSQL must be running first.

### Optional: PostgreSQL with Docker Compose

Instead of installing PostgreSQL in WSL, start the project database with:

```bash
docker compose up -d db
```

For this option, set `DATABASE_URL` in `.env` to:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5433/task_manager?schema=public"
```

The Compose database uses local development credentials and port `5433`, so it can run alongside PostgreSQL on port `5432`. Stop the container with `docker compose down`; the named volume keeps its data.

If PostgreSQL is not installed yet, install and start it in WSL:

```bash
sudo apt update
sudo apt install postgresql
sudo service postgresql start
```

1. **Create a local PostgreSQL role and database.** Replace the example password with a private local password. Prisma Migrate needs the role to be allowed to create a shadow database during development.

   Open the PostgreSQL shell:

   ```bash
   sudo -u postgres psql
   ```

   At the `postgres=#` prompt, run:

   ```sql
   CREATE ROLE taskflow_user WITH LOGIN PASSWORD 'choose-a-local-password' CREATEDB;
   CREATE DATABASE task_manager OWNER taskflow_user;
   \q
   ```

2. **Install project dependencies:**

   ```bash
   npm install
   ```

3. **Create the environment file and edit it:**

   ```bash
   cp .env.example .env
   ```

   Set `DATABASE_URL` to use the role, password, database, and local PostgreSQL port. Set `AUTH_SECRET` to a private random value. For example, generate one with:

   ```bash
   openssl rand -base64 32
   ```

   Keep `.env` private; it is ignored by Git.

4. **Generate Prisma Client and apply the checked-in migrations:**

   ```bash
   npx prisma generate --schema server/prisma/schema.prisma
   npx prisma migrate dev --schema server/prisma/schema.prisma
   ```

   To create the demo account and sample tasks, set `TASKFLOW_SEED_EMAIL` and
   `TASKFLOW_SEED_PASSWORD` in the root `.env` file, then run:

```bash
npx prisma db seed --schema server/prisma/schema.prisma
```

5. **Start the API and frontend together:**

   ```bash
   npm run dev
   ```

   The server's development script sets `NODE_OPTIONS=--experimental-global-webcrypto` for Ubuntu/WSL environments that need the Web Crypto global.

Once running:

- Frontend: http://localhost:5173
- API: http://localhost:3000

## Environment variables

All variables are read from `.env` in the project root. `.env.example` contains example values only.

| Variable                 | Required | Purpose                                                               |
| ------------------------ | -------- | --------------------------------------------------------------------- |
| `DATABASE_URL`           | Yes      | PostgreSQL connection string, including database name and schema      |
| `AUTH_SECRET`            | Yes      | Secret used by Auth.js to sign session tokens                         |
| `CLIENT_URL`             | No       | Allowed frontend origin for CORS; defaults to `http://localhost:5173` |
| `PORT`                   | No       | API port; defaults to `3000`                                          |
| `TASKFLOW_SEED_EMAIL`    | No       | Demo account email; required only when running the seed               |
| `TASKFLOW_SEED_PASSWORD` | No       | Demo account password; required only when running the seed            |

## Build

Compile the server and create the production frontend bundle:

```bash
npm run build
```

## Code quality

Run ESLint to check the code:

```bash
npm run lint
```

Run the automated tests. The configured PostgreSQL database must be running, with migrations applied:

```bash
npm test
```

The suite checks request validation, the public health endpoint, authentication requirements, and task ownership. The ownership test creates temporary accounts and a task, then removes them.

Run the browser smoke test. Install Chromium once with `npx playwright install chromium`, then run:

```bash
npm run test:ui
```

It checks that an unknown frontend route displays the not-found page and a link back to the task list.

Check formatting with Prettier:

```bash
npm run format:check
```

Format the supported project files:

```bash
npm run format
```

## Frontend routes

| Route             | Page                                 |
| ----------------- | ------------------------------------ |
| `/`               | Task list and task creation form     |
| `/tasks/new`      | Create task form                     |
| `/login`          | Registration and sign-in entry point |
| `/tasks/:id`      | Task details                         |
| `/tasks/:id/edit` | Edit task form                       |

## API

Base URL: `http://localhost:3000`
The OpenAPI 3.0 specification is available in [`openapi.yaml`](./openapi.yaml).

| Method | Endpoint              | Authentication | Success response                             |
| ------ | --------------------- | -------------- | -------------------------------------------- |
| GET    | `/api/health`         | No             | `200` with API status                        |
| POST   | `/api/auth/register`  | No             | `201` with the new user's public fields      |
| —      | `/auth/*`             | No             | Auth.js sign-in, sign-out, and session flows |
| GET    | `/api/items`          | Required       | `200` with `{ items, total, page, limit }`   |
| GET    | `/api/items/stats`    | Required       | `200` with `{ pending, completed, total }`   |
| GET    | `/api/categories`     | Required       | `200` with `{ categories }`                  |
| POST   | `/api/categories`     | Required       | `201` with the created category              |
| PATCH  | `/api/categories/:id` | Required       | `200` with the updated category              |
| DELETE | `/api/categories/:id` | Required       | `204` with no response body                  |
| GET    | `/api/items/:id`      | Required       | `200` with the task                          |
| POST   | `/api/items`          | Required       | `201` with the created task                  |
| PATCH  | `/api/items/:id`      | Required       | `200` with the updated task                  |
| DELETE | `/api/items/:id`      | Required       | `204` with no response body                  |

### Registration request

`POST /api/auth/register` accepts:

```json
{
  "name": "Demo User",
  "email": "demo@example.com",
  "password": "choose-a-password"
}
```

The name must contain 2–60 characters, the email must be valid, and the password must contain 8–72 characters. A successful request returns `201 Created`. Invalid data returns `400 Bad Request` with Zod `details`; an already registered email returns `409 Conflict`.

### Task request bodies

`POST /api/items` accepts:

```json
{
  "title": "Prepare the project presentation",
  "description": "Review the slides",
  "category": "Studies",
  "status": "PENDING",
  "dueDate": "2026-12-01T00:00:00.000Z"
}
```

The `title` field is required and must contain 1–120 characters. `description` is optional, can be `null`, and is limited to 1,000 characters. `category` is optional, defaults to `Personal`, and is limited to 40 characters. `status` is optional and accepts `PENDING` or `COMPLETED`. `dueDate` is optional, can be `null`, and must be a valid date.

`PATCH /api/items/:id` accepts one or more of the same fields. Unknown fields and empty update bodies are rejected with `400 Bad Request`.

### Category request bodies

`POST /api/categories` and `PATCH /api/categories/:id` accept:

```json
{
  "name": "Studies"
}
```

The name is required and must contain 1–40 characters after trimming. Category names are unique per user. Deleting a category that still has tasks returns 409 Conflict.

### Errors

Task routes only access tasks owned by the signed-in user.

| Status | When                                                        |
| ------ | ----------------------------------------------------------- |
| `400`  | Invalid registration, task, or category request body        |
| `401`  | Request without a valid session                             |
| `404`  | Task or category is missing or belongs to another user      |
| `409`  | Duplicate email or category; category still has tasks       |
| `429`  | Too many sign-in attempts or registrations from the same IP |
| `500`  | Unexpected server error                                     |

Sign-in is limited to 10 attempts per IP address per 15 minutes. Registration is limited to 5 attempts per IP address per hour.

Validation errors return an `error` message and a Zod `details` object:

```json
{
  "error": "Invalid task data",
  "details": {
    "formErrors": [],
    "fieldErrors": {
      "title": ["Validation message"]
    }
  }
}
```

Registration validation uses `Invalid registration data`. Malformed JSON returns `400 Bad Request` with `{ "error": "Invalid JSON body" }`.

### List query parameters

`GET /api/items` supports:

| Parameter  | Default            | Behavior                                                                        |
| ---------- | ------------------ | ------------------------------------------------------------------------------- |
| `search`   | Empty              | Case-insensitive match against title and description                            |
| `status`   | No status filter   | `PENDING` or `COMPLETED`; other values are ignored                              |
| `category` | No category filter | Exact category name; only the signed-in user's tasks are returned               |
| `sort`     | `createdAt`        | `createdAt`, `updatedAt`, `title`, or `dueDate`; unknown values use `createdAt` |
| `order`    | `desc`             | `asc` or `desc`; values other than `asc` use `desc`                             |
| `page`     | `1`                | Page number; values below 1 are clamped to 1                                    |
| `limit`    | `20`               | Results per page, clamped between 1 and 50                                      |

Example:

```http
GET /api/items?search=report&status=PENDING&sort=createdAt&order=desc&page=1&limit=20
```

## Manual verification

1. Register an account and sign in.
2. Create a task, mark it complete, and delete it.
3. Search for a task, switch between pending and completed filters, change sorting, and use the page controls.
4. Sign out, create or sign in with a second account, and confirm it cannot see the first account's tasks.
5. Open http://localhost:3000/api/health and confirm the API returns a status response.
