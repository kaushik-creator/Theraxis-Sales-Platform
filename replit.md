# Theraxis Internal Sales Platform

An internal CRM and sales operations platform for Theraxis.

## Architecture

- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui components
- **Backend**: Express.js + TypeScript (Node.js)
- **Database**: PostgreSQL via Drizzle ORM
- **Routing**: Wouter (client-side)
- **State**: TanStack Query (React Query)

## Features

- **Leads Inbox**: Server-side paginated lead list with filters (source, city, owner, stage), bulk assign/stage update, and quick add
- **Lead Detail**: Stage management, owner assignment, activity timeline, task management, deal creation
- **Deals Pipeline**: Kanban board (drag-to-move) + list toggle, owner/search filters, deal stats
- **Deal Detail**: Stage + owner, proposal builder, activity timeline, tasks, mark Won/Lost, convert to customer
- **Onboarding**: Won deals provisioning tracker with step-by-step checklist
- **Reports**: Charts for leads by source (pie), win rate by rep (bar), funnel by stage (horizontal bar), revenue pipeline
- **Settings**: Team member management, role assignment, session switcher (simulate users)
- **Webhook**: POST /api/internal/leads/webhook for website lead ingestion with dedup

## Routes

- `GET /api/internal/users` - List all internal users
- `POST /api/internal/users` - Create user
- `PATCH /api/internal/users/:id` - Update user
- `GET /api/internal/leads` - List leads (paginated, filterable)
- `POST /api/internal/leads` - Create lead
- `PATCH /api/internal/leads/:id` - Update lead
- `POST /api/internal/leads/bulk` - Bulk update leads
- `POST /api/internal/leads/webhook` - Webhook for website leads (deduplicated)
- `GET /api/internal/accounts` - List accounts
- `GET /api/internal/deals` - List deals
- `POST /api/internal/deals` - Create deal
- `PATCH /api/internal/deals/:id` - Update deal
- `POST /api/internal/activities` - Log activity
- `POST /api/internal/tasks` - Create task
- `PATCH /api/internal/tasks/:id` - Update task
- `POST /api/internal/provisioning/convert` - Convert won deal to customer
- `GET /api/internal/reports/leads-by-source` - Report
- `GET /api/internal/reports/leads-by-stage` - Report
- `GET /api/internal/reports/win-rate` - Report
- `GET /api/internal/reports/revenue-pipeline` - Report

## Database Schema

Tables: `internal_users`, `leads`, `accounts`, `contacts`, `deals`, `activities`, `tasks`, `provisioning`, `audit_log`

## Running

The app uses the `Start application` workflow which runs `npm run dev`. This starts both the Express backend and the Vite frontend on port 5000.

## Seed Data

On first startup, the database is seeded with:
- 5 internal users (admin, manager, 2 sales reps, ops)
- 8 leads in various stages
- 5 deals with proposals
- Activities and tasks
- 1 completed provisioning record
