# Taskflow — Task Manager

A full-stack web application that helps users organize their tasks. This project is being built for a web development course.

## Technology Stack

- React, Vite, and TypeScript for the frontend.
- Node.js and Express for the API.
- PostgreSQL and Prisma for data storage.

## Requirements

- Node.js 20 or later.
- A local or hosted PostgreSQL database.

## Setup

1. Copy `.env.example` to `.env` and configure `DATABASE_URL`.
2. Install dependencies with `npm install`.
3. From the `server` directory, run `npx prisma generate` and `npx prisma migrate dev --name init`.
4. Run `npm run dev` from the project root.

The frontend will be available at `http://localhost:5173` and the API at `http://localhost:3000`.

## Current Status

The first screen lets you add, search, filter, complete, and delete sample tasks. These changes are stored temporarily in the browser and are lost when the page reloads. The API has a health-check route, and the initial PostgreSQL schema is ready. Sign-in and persistent storage will be added in later steps.