# Taskflow — Task Manager

Taskflow is a full-stack task manager. Users can register with an email and password, sign in, and manage tasks and categories that belong to their account.

## Demo

[Open Taskflow](https://taskflow-app-avxk.onrender.com)

The demo is deployed on Render with a PostgreSQL database hosted on Neon. See [Deployment](#deployment-render-and-neon). On Render's free plan the service may sleep when idle, so the first request can take a while.

You can create your own account on the sign-in page, or use the demo account of the published app. The demo account's credentials are not stored in this repository; ask the project owner for them. It is a different account from the optional local seed account described in [Demo and seed accounts](#demo-and-seed-accounts).

### Demo account

- **Email:** `taskflow.demo.20261205@example.com`
- **Password:** `taskflow.demo`

## Features

- Account registration and sign-in with Auth.js Credentials, using a custom React sign-in form
- Password hashing with bcryptjs
- Session-protected API routes with per-user ownership: users can only read, edit, and delete their own tasks and categories
- Create, list, view, update, complete, and delete tasks
- Task detail page and a form to create and edit tasks (title, description, category, status, and due date)
- Per-user categories stored as related records: create, rename, and delete categories (only when they have no tasks), and filter tasks by category. Deleting a category asks for confirmation with the browser's built-in confirm prompt
- Accessible delete confirmation dialog for tasks, on the task list and on the task detail page (native modal `<dialog>` with `aria-labelledby` and `aria-describedby`)
- Search task titles and descriptions, filter by status and category, sort, and paginate task results
- Task counters for pending and completed tasks, provided by `GET /api/items/stats`
- Responsive React interface with client-side routing and a not-found page
- Request validation with Zod, rate limiting on sign-in and registration, and security headers with Helmet
- OpenAPI 3.0 specification in [`openapi.yaml`](./openapi.yaml)
- Optional Docker Compose PostgreSQL database for local development
- Optional seed script that creates a local development account with sample tasks
- GitHub Actions workflow that checks formatting, lint, server tests, and build

## Tech stack

| Layer          | Technologies                                                                             |
| -------------- | ---------------------------------------------------------------------------------------- |
| Frontend       | React 18, React Router, Vite, TypeScript                                                 |
| Backend        | Node.js, Express 4, TypeScript                                                           |
| Database       | PostgreSQL with Prisma ORM and Prisma Migrate                                            |
| Authentication | Auth.js for Express, Credentials provider with JWT sessions, bcryptjs                    |
| Validation     | Zod                                                                                      |
| Security       | Helmet, express-rate-limit, CORS restricted to `CLIENT_URL`                              |
| API docs       | OpenAPI 3.0 (`openapi.yaml`)                                                             |
| Quality        | ESLint, Prettier                                                                         |
| Tests          | Node.js test runner with `tsx` (server), Playwright (browser smoke test)                 |
| Infrastructure | Docker Compose (local database), Render (web service), Neon (PostgreSQL), GitHub Actions |

## Project structure

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions: format, lint, test, build
├── client/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts              # Reads the root .env (envDir: '..')
│   └── src/
│       ├── api.ts                  # API_URL (VITE_API_URL or default)
│       ├── App.tsx                 # Task list, filters, categories, delete dialog
│       ├── AuthPage.tsx            # Sign-in and registration
│       ├── TaskPage.tsx            # Task detail, create, and edit
│       ├── main.tsx                # Router and not-found page
│       ├── styles.css
│       └── vite-env.d.ts
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 20261127103548_init/
│   │   │   ├── 20261127103916_add_task_category/
│   │   │   ├── 20261203105601_add_category_model/
│   │   │   └── migration_lock.toml
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── app.ts                  # Express app, middleware, routers
│   │   ├── auth.ts                 # Prisma client and Auth.js configuration
│   │   ├── index.ts                # Server entry point
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts
│   │   │   ├── category.controller.ts
│   │   │   └── task.controller.ts
│   │   ├── middleware/
│   │   │   ├── error-handler.ts
│   │   │   └── require-user.ts
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── category.routes.ts
│   │   │   └── task.routes.ts
│   │   └── services/
│   │       ├── auth.service.ts
│   │       ├── category.service.ts
│   │       └── task.service.ts
│   └── tests/
│       ├── api.test.ts
│       ├── ownership.test.ts
│       └── validation.test.ts
├── ui-tests/
│   └── smoke.spec.ts               # Playwright browser test
├── .env.example
├── .gitignore
├── .prettierignore
├── .prettierrc.json
├── docker-compose.yml              # Local PostgreSQL database
├── eslint.config.mjs
├── openapi.yaml                    # OpenAPI 3.0 specification
├── package.json
├── package-lock.json
├── playwright.config.ts
├── render.yaml                     # Render deployment configuration
└── Web_development_CRUD_project_description.pdf
```

## Requirements

- Node.js 24 (the version used by CI and Render) and npm
- PostgreSQL, either installed locally or started with Docker Compose (the Compose file and CI use PostgreSQL 16)

## Setup on Ubuntu or WSL

Run these commands from the project root.

1. **Start a PostgreSQL database.** Choose one option.

   **Option A: Docker Compose.** Start the project database:

   ```bash
   docker compose up -d db
   ```

   For this option, use this connection string as `DATABASE_URL` in step 3:

   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5433/task_manager?schema=public"
   ```

   The Compose database uses local development credentials and port `5433`, so it can run alongside PostgreSQL on port `5432`. Stop the container with `docker compose down`; the named volume keeps its data.

   **Option B: PostgreSQL installed in WSL or Ubuntu.** If PostgreSQL is not installed yet, install and start it:

   ```bash
   sudo apt update
   sudo apt install postgresql
   sudo service postgresql start
   ```

   Then create a local PostgreSQL role and database. Replace the example password with a private local password. Prisma Migrate needs the role to be allowed to create a shadow database during development.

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

   Set `DATABASE_URL` to use the role, password, database, and port of the database from step 1. Set `AUTH_SECRET` to a private random value. For example, generate one with:

   ```bash
   openssl rand -base64 32
   ```

   Keep `.env` private; it is ignored by Git. See [Environment variables](#environment-variables) for the other values.

4. **Generate Prisma Client and apply the checked-in migrations:**

   ```bash
   npx prisma generate --schema server/prisma/schema.prisma
   npx prisma migrate dev --schema server/prisma/schema.prisma
   ```

5. **Optional: create the local seed account and sample tasks.** Set `TASKFLOW_SEED_EMAIL` and `TASKFLOW_SEED_PASSWORD` in the root `.env` file, then run:

   ```bash
   npx prisma db seed --schema server/prisma/schema.prisma
   ```

   See [Demo and seed accounts](#demo-and-seed-accounts) for what the seed creates.

6. **Start the API and frontend together:**

   ```bash
   npm run dev
   ```

   The server's development script reads the root `.env` file and sets `NODE_OPTIONS=--experimental-global-webcrypto` for Ubuntu/WSL environments that need the Web Crypto global.

Once running:

- Frontend: <http://localhost:5173>
- API: <http://localhost:3000>

## Demo and seed accounts

Taskflow has two separate kinds of demo account.

| Account               | Where it exists                     | How it is created                                                              | Credentials                                                                          |
| --------------------- | ----------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Published demo        | The deployed app on Render          | Managed by the project owner; it is not created by anything in this repository | Not stored in this repository. Ask the project owner, or register your own account   |
| Local seed (optional) | Your own local development database | `npx prisma db seed --schema server/prisma/schema.prisma`, run manually        | The email and password you set in `TASKFLOW_SEED_EMAIL` and `TASKFLOW_SEED_PASSWORD` |

The seed script (`server/prisma/seed.ts`):

- Requires `TASKFLOW_SEED_EMAIL` and `TASKFLOW_SEED_PASSWORD`, and fails if either is missing. The password must contain 8–72 characters.
- Creates a user named `Taskflow Demo` with that email if it does not exist. An existing user with the same email is left unchanged, including its password.
- Creates the categories `Studies` and `Project` for that user.
- Creates two sample tasks: one pending (`Prepare the project presentation`) and one completed (`Review the database schema`). Running the seed again updates these two tasks instead of duplicating them.

The seed is not run by the Render build, so it never creates accounts in the deployed database. `.env.example` contains placeholder seed values only; choose your own password and keep it in your private `.env` file.

## Environment variables

Local development reads variables from the `.env` file in the project root: the server's development script loads `../.env`, and Vite reads the same file (`envDir: '..'`). `.env.example` contains example values only. On Render, variables are set in the service configuration instead (see [Deployment](#deployment-render-and-neon)).

| Variable                 | Required          | Purpose                                                                                                                                        |
| ------------------------ | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`           | Yes               | PostgreSQL connection string, including database name and schema                                                                               |
| `AUTH_SECRET`            | Yes               | Secret used by Auth.js to sign session tokens; the server refuses to start without it                                                          |
| `CLIENT_URL`             | No                | Allowed frontend origin for CORS and Auth.js redirects; defaults to `http://localhost:5173`                                                    |
| `PORT`                   | No                | API port; defaults to `3000`                                                                                                                   |
| `VITE_API_URL`           | No                | API base URL used by the frontend. If unset, the frontend uses `http://localhost:3000` in development and the same origin in production builds |
| `NODE_ENV`               | No                | When set to `production`, the server also serves the built frontend from `client/dist` and enables HSTS. Render sets it                        |
| `TASKFLOW_SEED_EMAIL`    | Only for the seed | Email of the local seed account                                                                                                                |
| `TASKFLOW_SEED_PASSWORD` | Only for the seed | Password of the local seed account (8–72 characters)                                                                                           |

## Commands

Run these from the project root.

| Command                                                          | What it does                                                               |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `npm install`                                                    | Install dependencies for the root, `client`, and `server` workspaces       |
| `npm run dev`                                                    | Start the API (`tsx watch`) and the Vite frontend together                 |
| `npm run build`                                                  | Compile the server (`tsc`) and build the frontend (`tsc -b && vite build`) |
| `npm run start --workspace server`                               | Run the compiled server (`node dist/index.js`); run `npm run build` first  |
| `npm run lint`                                                   | Check the project with ESLint                                              |
| `npm run format:check`                                           | Check formatting with Prettier                                             |
| `npm run format`                                                 | Format supported files with Prettier                                       |
| `npm test`                                                       | Run the server tests (requires a database; see [Testing](#testing))        |
| `npm run test:ui`                                                | Run the Playwright browser test                                            |
| `npx prisma generate --schema server/prisma/schema.prisma`       | Generate Prisma Client                                                     |
| `npx prisma migrate dev --schema server/prisma/schema.prisma`    | Apply migrations in development                                            |
| `npx prisma migrate deploy --schema server/prisma/schema.prisma` | Apply migrations without creating new ones (used by CI and Render)         |
| `npx prisma db seed --schema server/prisma/schema.prisma`        | Create the optional local seed account and sample tasks                    |

## Testing

### Server tests

```bash
npm test
```

This runs `tsx --test tests/*.test.ts` in the `server` workspace. The script loads environment variables from `.env.test` in the project root, which is ignored by Git. Create it with at least `DATABASE_URL` and `AUTH_SECRET`, or export the same variables in your shell as the CI workflow does. Use a database dedicated to tests, with the migrations applied (for example, run `npx prisma migrate deploy --schema server/prisma/schema.prisma` with that `DATABASE_URL`).

The test files cover:

- `tests/validation.test.ts` — Zod schemas, with no HTTP or database requests:
  - task input trims the title and category;
  - task input rejects a blank title and an unknown field such as `userId`;
  - task update rejects an empty body and accepts a status change;
  - registration trims the name and email;
  - registration rejects an invalid email together with a short password.
- `tests/api.test.ts` — the Express app on a random port:
  - `GET /api/health` returns `200` with `status: "ok"` and the `x-content-type-options: nosniff` header;
  - `GET /api/items` and `GET /api/categories` return `401` without a session;
  - five empty `POST /api/auth/register` requests return `400`, and the sixth returns `429` because of the registration rate limit.
- `tests/ownership.test.ts` — an end-to-end flow against the database, using two temporary accounts:
  - registers both accounts and signs them in through the Auth.js CSRF and credentials endpoints, checking the session email;
  - categories: the owner creates a category (`201`), a duplicate name returns `409`, and the category is listed for the owner but not for the other user;
  - tasks: search by title, pagination (`limit=2`, sorted by title) with a total of 3 tasks and no repeated items across pages, and filtering by category for the owner and for the other user (who sees none);
  - ownership: the other user receives `404` when reading, editing, or deleting the owner's task, and when renaming or deleting the owner's category; the owner can still read the task;
  - categories again: deleting a category that still has a task returns `409`, renaming it returns `200`, and deleting an empty category returns `204`;
  - cleanup: both temporary accounts are deleted at the end, even if an assertion fails.

These tests do not cover the React interface, `GET /api/items/stats`, task updates or deletion by their owner, the status filter, or the sign-in rate limit.

### Browser test

```bash
npx playwright install chromium
npm run test:ui
```

`playwright.config.ts` starts the Vite development server on `http://127.0.0.1:5173` automatically (or reuses one that is already running outside CI). The only test, `ui-tests/smoke.spec.ts`, opens an unknown route and checks that the "Page not found" heading is visible and that the "Back to tasks" link points to `/`. It does not need the API or a database, and it does not test signing in, tasks, categories, or the delete dialog.

### Continuous integration

`.github/workflows/ci.yml` runs on pushes and pull requests to `main`. It starts a PostgreSQL 16 service, then runs `npm ci`, `prisma generate`, `prisma migrate deploy`, `npm run format:check`, `npm run lint`, `npm test`, and `npm run build`. It does not run the Playwright test.

## Code quality

Check the code with ESLint:

```bash
npm run lint
```

Check formatting with Prettier:

```bash
npm run format:check
```

Format the supported project files:

```bash
npm run format
```

## Frontend routes

| Route             | Page                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| `/`               | Task list with search, filters, sorting, pagination, category management, and a quick create form |
| `/login`          | Sign-in and registration                                                                          |
| `/tasks/new`      | Create task form                                                                                  |
| `/tasks/:id`      | Task details, with a link to edit and a delete button that opens the confirmation dialog          |
| `/tasks/:id/edit` | Edit task form                                                                                    |
| any other path    | "Page not found" page with a link back to `/`                                                     |

Visitors without a session who open `/` or any `/tasks/...` route are redirected to `/login`.

## API

Base URL in development: `http://localhost:3000`. In the deployed app, the API is served from the same origin as the frontend.

The OpenAPI 3.0 specification is available in [`openapi.yaml`](./openapi.yaml).

Protected routes use the Auth.js session cookie. Requests from the frontend must include credentials, and the server only allows CORS requests from `CLIENT_URL`.

| Method | Endpoint              | Authentication | Success response                                      |
| ------ | --------------------- | -------------- | ----------------------------------------------------- |
| GET    | `/api/health`         | No             | `200` with API status                                 |
| POST   | `/api/auth/register`  | No             | `201` with `{ user }` (public fields of the new user) |
| —      | `/auth/*`             | No             | Auth.js sign-in, sign-out, CSRF, and session flows    |
| GET    | `/api/items`          | Required       | `200` with `{ items, total, page, limit }`            |
| GET    | `/api/items/stats`    | Required       | `200` with `{ pending, completed, total }`            |
| GET    | `/api/items/:id`      | Required       | `200` with the task                                   |
| POST   | `/api/items`          | Required       | `201` with the created task                           |
| PATCH  | `/api/items/:id`      | Required       | `200` with the updated task                           |
| DELETE | `/api/items/:id`      | Required       | `204` with no response body                           |
| GET    | `/api/categories`     | Required       | `200` with `{ categories }`                           |
| POST   | `/api/categories`     | Required       | `201` with `{ category }`                             |
| PATCH  | `/api/categories/:id` | Required       | `200` with `{ category }`                             |
| DELETE | `/api/categories/:id` | Required       | `204` with no response body                           |

Tasks are returned with `category` as the category name (a string). Any other `/api/*` path returns `404` with `{ "error": "API route not found" }`.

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

The `title` field is required and must contain 1–120 characters. `description` is optional, can be `null`, and is limited to 1,000 characters. `category` is optional, defaults to `Personal`, and is limited to 40 characters; if the signed-in user has no category with that name, it is created. `status` is optional and accepts `PENDING` or `COMPLETED`. `dueDate` is optional, can be `null`, and must be a valid date.

`PATCH /api/items/:id` accepts one or more of the same fields. Unknown fields and empty update bodies are rejected with `400 Bad Request`.

### Category request bodies

`POST /api/categories` and `PATCH /api/categories/:id` accept:

```json
{
  "name": "Studies"
}
```

The name is required and must contain 1–40 characters after trimming. Category names are unique per user. Deleting a category that still has tasks returns `409 Conflict`.

### Errors

Task and category routes only access records owned by the signed-in user.

| Status | When                                                                 |
| ------ | -------------------------------------------------------------------- |
| `400`  | Invalid registration, task, or category request body; malformed JSON |
| `401`  | Request without a valid session                                      |
| `404`  | Task or category is missing or belongs to another user               |
| `409`  | Duplicate email or category name; category still has tasks           |
| `429`  | Too many sign-in attempts or registrations from the same IP address  |
| `500`  | Unexpected server error                                              |

Sign-in (`/auth/callback/credentials`) is limited to 10 requests per IP address per 15 minutes. Registration is limited to 5 requests per IP address per hour.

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

Registration validation uses `Invalid registration data`, and category validation uses `Invalid category data`. Malformed JSON returns `400 Bad Request` with `{ "error": "Invalid JSON body" }`.

### List query parameters

`GET /api/items` supports:

| Parameter  | Default            | Behavior                                                                                                                                            |
| ---------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search`   | Empty              | Case-insensitive match against title and description                                                                                                |
| `status`   | No status filter   | `PENDING` or `COMPLETED`; other values are ignored                                                                                                  |
| `category` | No category filter | Exact category name; only the signed-in user's tasks are returned                                                                                   |
| `sort`     | `createdAt`        | `createdAt`, `updatedAt`, `title`, or `dueDate`; unknown values use `createdAt`. Tasks without a due date are listed last when sorting by `dueDate` |
| `order`    | `desc`             | `asc` or `desc`; values other than `asc` use `desc`                                                                                                 |
| `page`     | `1`                | Page number; values below 1 are clamped to 1                                                                                                        |
| `limit`    | `20`               | Results per page, clamped between 1 and 50                                                                                                          |

Example:

```http
GET /api/items?search=report&status=PENDING&category=Studies&sort=dueDate&order=asc&page=1&limit=20
```

## Deployment (Render and Neon)

The deployed app runs as a single Render web service, defined in [`render.yaml`](./render.yaml), with its PostgreSQL database hosted on Neon. In production, the Express server serves both the API and the built frontend (`client/dist`) from the same origin, so the frontend sends API requests to the same origin (`VITE_API_URL` is not set).

The service `taskflow-app` uses the Node runtime on Render's `free` plan:

- **Build command:** `npm ci --include=dev && npx prisma generate --schema server/prisma/schema.prisma && npx prisma migrate deploy --schema server/prisma/schema.prisma && npm run build`. Migrations are therefore applied to the configured database on every build. The seed script is not run.
- **Start command:** `npm run start --workspace server`
- **Health check path:** `/api/health`

Environment variables defined in `render.yaml`:

| Variable       | Value in `render.yaml`                                                                   |
| -------------- | ---------------------------------------------------------------------------------------- |
| `NODE_VERSION` | `24.22.1`                                                                                |
| `NODE_ENV`     | `production`                                                                             |
| `DATABASE_URL` | Not stored in the repository (`sync: false`); enter the Neon connection string in Render |
| `AUTH_SECRET`  | Generated by Render (`generateValue: true`)                                              |
| `CLIENT_URL`   | The service's own public URL (`RENDER_EXTERNAL_URL`)                                     |

To deploy your own copy:

1. Create a PostgreSQL database in Neon and copy its connection string.
2. In Render, create a Blueprint from this repository so that `render.yaml` is applied.
3. When prompted, set `DATABASE_URL` to the Neon connection string. Never commit this value or add it to `.env.example`.
4. Deploy. The build applies the migrations to the Neon database, and Render uses `/api/health` as the service's health check.

## Manual verification

1. Register an account and sign in.
2. Create a task from the list page and from `/tasks/new`, open its detail page, and edit it.
3. Create, rename, and delete a category, and filter the task list by category.
4. Mark a task complete, then delete a task and confirm the dialog (also try canceling it).
5. Search for a task, switch between pending and completed filters, change sorting, and use the page controls.
6. Sign out, create or sign in with a second account, and confirm it cannot see the first account's tasks or categories.
7. Open <http://localhost:3000/api/health> and confirm the API returns a status response.
