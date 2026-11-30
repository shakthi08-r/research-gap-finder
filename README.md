# Research Gap Finder

**Academic Literature Comparison and Research Gap Analysis Platform**

Research Gap Finder is a structured web application built for engineering students and academic researchers to catalog published studies, compare methodologies and datasets, distinguish author-reported limitations from researcher observations, document candidate research gaps with source traceability, and export formal academic reports.

---

## Core Modules

1. **Public Landing Page (`/`)** — Formal academic overview, capabilities, and 3-step workflow.
2. **Authentication (`/login`, `/register`, `/forgot-password`, `/reset-password`)** — Supabase Authentication with persistent sessions, password recovery, and protected dashboard routes. Includes an automatic Local Storage fallback (with salted PBKDF2-SHA256 password hashing) when Supabase credentials are not yet configured.
3. **Research Dashboard (`/dashboard`)** — Data-driven metrics (papers analysed, active projects, documented limitations, identified gaps), recent activity feed, progress breakdown, quick actions, and optional illustrative sample data loader/remover.
4. **Research Projects (`/projects`, `/projects/:id`)** — Multi-project workspace management with objectives, research questions, project switching, and paper associations.
5. **Research Paper Library (`/papers`, `/papers/:id`)** — 6-section paper entry form supporting partial entries, search, filtering, sorting, pagination, clickable DOI/URL links, and dated structured literature notes.
6. **Literature Review Matrix (`/matrix`)** — Horizontally scrollable comparison spreadsheet with sticky headers/title column, sorting, multi-paper selection, direct launch into Comparative Analysis, and RFC 4180 CSV export.
7. **Comparative Analysis (`/compare`)** — Side-by-side comparison of 2 to 5 papers across 9 dimensions (A–I), strictly distinguishing consistent data, documented limitations/differences, and unavailable data without fabricating comparisons, plus saved comparison observations.
8. **Dataset Comparison (`/datasets`)** — Dedicated dataset inventory and comparison table with filters, CSV export, and quantitative bar charts (Recharts) that strictly plot only verified positive numeric entries and explicitly list excluded records.
9. **Research Gap Identification (`/gaps`)** — Structured gap documentation with explicit separation between author-reported limitations, researcher-observed limitations, and comparative inferences; supporting paper evidence linking; unverified gap warnings; and a **Potential Research Opportunities** summary.
10. **Report Generation (`/reports`)** — Live 9-section academic report preview (IEEE or APA reference formatting derived strictly from entered metadata), vector PDF print stylesheet (`Export / Print PDF`), and CSV exports.
11. **Settings & Profile (`/settings`)** — Researcher profile, affiliation, pagination/citation defaults, password updates, sample data controls, and sign out.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS
- **Routing:** React Router v6
- **Forms & Validation:** React Hook Form, Zod, `@hookform/resolvers`
- **Charts:** Recharts
- **Icons:** Lucide React
- **Backend & Database:** Supabase Auth + PostgreSQL with Row Level Security (RLS)

---

## Project Structure

```text
research-gap-finder/
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
├── vercel.json
├── netlify.toml
├── .replit
├── .env.example
├── supabase/
│   └── schema.sql               # Complete 9-table PostgreSQL schema + RLS policies
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css                # Academic typography & print PDF stylesheet
    ├── types/
    │   └── database.ts          # Domain & database table TypeScript types
    ├── utils/
    │   ├── formatters.ts        # CSV export, citations, date & comparison helpers
    │   └── demoData.ts          # Clearly labelled illustrative sample records
    ├── services/
    │   ├── supabaseClient.ts    # Supabase initialization (anon key only)
    │   ├── authService.ts       # Supabase Auth + salted PBKDF2 local fallback
    │   └── dataService.ts       # 9-table CRUD service (Supabase + local fallback)
    ├── context/
    │   ├── AuthContext.tsx
    │   └── WorkspaceContext.tsx
    ├── layouts/
    │   └── DashboardLayout.tsx  # Fixed sidebar, top bar, project switcher, search
    ├── components/
    │   ├── auth/ProtectedRoute.tsx
    │   ├── papers/PaperFormModal.tsx
    │   └── ui/                  # BrandLogo, Button, Badge, Modal, ConfirmDialog, etc.
    └── pages/
        ├── LandingPage.tsx
        ├── AuthPages.tsx
        ├── DashboardPage.tsx
        ├── ProjectsPage.tsx
        ├── ProjectDetailPage.tsx
        ├── PapersPage.tsx
        ├── PaperDetailPage.tsx
        ├── LiteratureMatrixPage.tsx
        ├── ComparativeAnalysisPage.tsx
        ├── DatasetComparisonPage.tsx
        ├── ResearchGapsPage.tsx
        ├── ReportsPage.tsx
        └── SettingsPage.tsx
```

---

## Local Setup & Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables (Supabase)

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Set your Supabase project values in `.env`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

> **Security Note:** Never expose the Supabase `service_role` key in frontend code or `.env` variables prefixed with `VITE_`. Only the public `anon` key should be used in the browser, protected by Row Level Security policies.

If `.env` is omitted, the app runs cleanly in **Local Storage Mode** with salted PBKDF2-SHA256 password hashing so you can test every feature immediately.

### 3. Provision the Supabase PostgreSQL Database

1. Open your Supabase project dashboard.
2. Navigate to **SQL Editor** → **New Query**.
3. Copy and execute the full contents of [`supabase/schema.sql`](supabase/schema.sql).
4. Verify all 9 tables (`profiles`, `research_projects`, `research_papers`, `project_papers`, `literature_notes`, `paper_comparisons`, `research_gaps`, `gap_evidence`, `dataset_records`) and their Row Level Security policies are active under **Database → Tables**.
5. Under **Authentication → URL Configuration**, add your site URL and `/reset-password` redirect URL.

### 4. Run Locally

```bash
npm run dev
```

### 5. Production Build & Type Check

```bash
npm run typecheck
npm run build
npm run preview
```

---

## Deployment Configuration Included

SPA rewrite rules for direct URL access are preconfigured for:
- **Replit Static Deployment:** `.replit`
- **Vercel:** `vercel.json`
- **Netlify:** `netlify.toml`

Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting provider's environment variables before building for production.
