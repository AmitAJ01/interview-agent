# InterviewOS 🎯

> **AI-Powered, Job-Description-Driven Interview Preparation Platform**  
> Prepare with precision: turn any target Job Description (JD) into tailored technical practice, truthful resume enhancements, and realistic AI mock interview simulations.

---

## 🌟 Key Features

1. **Job Description Workspaces**: Create, manage, and isolate tailored preparation workspaces for each company and role. AI automatically extracts core competencies, requirements, and seniority tiers.
2. **Resume Intelligence & Gap Diagnostic**: Cross-examine your resume against target JDs, uncover unstated or weak requirements, generate truthful bullet point enhancements, and practice resume-probing interview questions.
3. **Targeted Technical Practice**: DSA, System Design, SQL, and Role-Specific problem sets aligned with the target role, complete with test cases, explanations, and hints.
4. **AI Mock Interview Agent**: Adaptive multi-turn interview simulations with state tracking, dynamic follow-ups, time limits, and executive scorecards.
5. **Sandboxed Coding Workspace**: In-browser code workspace with test execution for zero-latency algorithmic preparation.
6. **$0 / Month Free-Tier Architecture**: Built with free-tier Supabase (PostgreSQL + Auth + Storage) and Google Gemini API (AI Studio free tier) with zero credit card billing required during development and personal testing.

---

## 🏗️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router, Turbopack, TypeScript)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) with a sleek, dark-slate SaaS design system
- **Database & Auth**: [Supabase](https://supabase.com/) (PostgreSQL with Row Level Security, Supabase Auth, SSR cookie management)
- **AI Engine**: [Google Gemini API](https://aistudio.google.com/) (server-side structured JSON output mode)
- **Icons & Components**: [Lucide React](https://lucide.dev/), Radix-inspired accessible primitives
- **Validation**: [Zod](https://zod.dev/)
- **Testing**: [Vitest](https://vitest.dev/)

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js**: v18.18+ or v20+ or v22+
- **npm** (or pnpm/yarn)
- *(Optional)* Free [Supabase](https://supabase.com) account
- *(Optional)* Free [Google AI Studio](https://aistudio.google.com) API key

### 2. Clone and Install Dependencies
```bash
git clone <repository-url>
cd InterviewOS
npm install
```

### 3. Environment Configuration
Copy the provided `.env.example` template:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your credentials:
```env
# Supabase Configuration (Dashboard -> Project Settings -> API)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-api-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key-here

# Google Gemini API Key (https://aistudio.google.com/)
GEMINI_API_KEY=your-gemini-api-key-here

# Application Base URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> 💡 **Demo / Preview Mode Note**:  
> If you launch without configuring `.env.local`, InterviewOS automatically activates **Demo Mode**. You can immediately explore pre-seeded JD workspaces, interactive dashboards, and simulation flows without hitting any external services!

### 4. Run Database Migrations (Supabase)
To run live on your Supabase instance:
1. Navigate to your Supabase project dashboard at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** tab from the left navigation.
3. Open `supabase/migrations/20261026000001_initial_schema.sql` in this repo, copy its contents, paste them into the SQL editor, and click **Run**.
4. Open `supabase/migrations/20261026000002_rls_policies.sql`, paste its contents, and click **Run**.

This creates:
- `profiles` table with automatic `on_auth_user_created` trigger for Supabase Auth signups
- `job_descriptions`, `resumes`, `resume_analyses`, `practice_questions`, `practice_attempts`, `interview_sessions`, `interview_turns`, and `interview_reports`
- Strict Row Level Security (RLS) policies isolating user data by `auth.uid()`
- Performance indexes on foreign keys and timestamps

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Testing and Verification

Run the automated test suite with Vitest:
```bash
npm test
```

Run ESLint verification:
```bash
npm run lint
```

Build the production application:
```bash
npm run build
```

---

## 📁 Repository Structure

```text
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── layout.tsx         # Auth split layout with SaaS hero panel
│   │   │   ├── login/page.tsx     # Email + OAuth + Demo login
│   │   │   ├── signup/page.tsx    # Registration with password strength meter
│   │   │   └── reset-password/    # Password recovery flow
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx         # Dashboard shell with sidebar and header
│   │   │   ├── dashboard/page.tsx # Overview metrics, readiness & activity
│   │   │   ├── jobs/page.tsx      # Job workspaces manager
│   │   │   ├── resumes/page.tsx   # Resume gap diagnostic preview
│   │   │   ├── practice/page.tsx  # Categorized technical practice hub
│   │   │   ├── interviews/page.tsx# AI Mock Interview agent hub
│   │   │   ├── code-editor/       # Code execution & algorithm sandbox
│   │   │   └── settings/page.tsx  # User profile & environment health
│   │   ├── auth/callback/route.ts # OAuth & magic link PKCE handler
│   │   ├── globals.css            # Tailwind CSS styling & custom scrollbars
│   │   ├── layout.tsx             # Root HTML layout
│   │   └── page.tsx               # Product landing hero
│   ├── components/
│   │   ├── dashboard/             # AppSidebar, AppHeader, WorkspaceContext, Modals
│   │   └── ui/                    # Button, Card, Input, Badge, Alert, Modal, Tabs, Skeleton
│   ├── lib/
│   │   ├── auth-actions.ts        # Server Actions for auth and session management
│   │   ├── env.ts                 # Zod environment variable parser & health check
│   │   ├── mock-data.ts           # Pre-seeded JD workspaces & demo metrics
│   │   ├── utils.ts               # cn() class merging utility
│   │   ├── validation.ts          # Zod schemas for JDs and profile updates
│   │   └── supabase/              # Browser, server, and middleware clients
│   ├── middleware.ts              # Route protection and session refresh proxy
│   └── types/database.ts          # PostgreSQL TypeScript types
├── supabase/
│   └── migrations/
│       ├── 20261026000001_initial_schema.sql  # Normalized schema & triggers
│       └── 20261026000002_rls_policies.sql    # Row Level Security policies
├── tests/
│   ├── database-schema.test.ts    # SQL schema and RLS policy verification
│   ├── env.test.ts                # Environment parser & guardrail tests
│   ├── mock-data.test.ts          # Seed data integrity tests
│   └── validation.test.ts         # Zod schema validation tests
├── .env.example                   # Clean template with placeholders only
├── package.json
├── tsconfig.json
└── vitest.config.mts              # Vitest test runner configuration
```

---

## 🔒 Security Architecture & Guardrails

- **Zero-Trust Database Access**: Supabase PostgreSQL tables are locked down with Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`). Users can only query and mutate records matching `auth.uid() = user_id`.
- **Server-Side API Keys**: `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are never bundled into the client build. All AI interactions and administrative operations occur inside Next.js Server Components, Server Actions, or Route Handlers.
- **Graceful Quota Handling**: Circuit-breaker and demo fallbacks ensure the app never crashes when external free-tier quotas (e.g. Gemini 15 RPM) are reached.
