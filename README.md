# FixFlow

FixFlow is a cloud-based, multi-tenant Repair Management Software (RMS) designed for modern repair businesses — from smartphone and laptop shops to appliance service centres and data-recovery labs.

## Features

- **Multi-tenant SaaS** — each repair shop gets its own isolated workspace.
- **Mobile-first UI** — technicians work on phones; owners manage from desktops.
- **API-first architecture** — every feature is exposed via REST / RPC.
- **Real-time updates** — Supabase Realtime pushes ticket-status changes and chat messages without polling.
- **Zero-trust security** — Row-Level Security (RLS) enforced at the database layer.

## Stack

- Frontend: Next.js 15 (App Router), Tailwind CSS, shadcn/ui, React Query
- Backend / API: Next.js Route Handlers + Supabase
- Database: Supabase PostgreSQL (with RLS)
- Auth: Supabase Auth
- Storage: Supabase Storage
- Realtime: Supabase Realtime
- SMS / OTP: Twilio Programmable SMS + Twilio Verify
- Email: SendGrid

## Local Development Setup

### Prerequisites

- Node.js v20 LTS or later
- npm v10 or later
- Supabase CLI
- Git

### Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Copy environment variables: `cp .env.example .env.local` and fill them.
4. Start Supabase locally: `supabase start`
5. Run database migrations: `supabase db push`
6. Seed demo data: `npm run db:seed`
7. Start the dev server: `npm run dev`
8. Open [http://localhost:3000](http://localhost:3000)