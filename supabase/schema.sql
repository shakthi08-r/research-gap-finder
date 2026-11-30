-- =============================================================================
-- Research Gap Finder — Production PostgreSQL Schema for Supabase
-- =============================================================================
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query).
-- It creates all 9 domain tables, foreign keys, indexes, updated_at triggers,
-- automatic profile provisioning on auth signup, and strict Row Level Security.
-- =============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Utility Trigger: automatically maintain updated_at timestamps
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. PROFILES
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  institution text default '',
  research_area text default '',
  default_page_size integer not null default 10 check (default_page_size in (10, 25, 50)),
  citation_style text not null default 'IEEE' check (citation_style in ('IEEE', 'APA')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, institution)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'institution', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. RESEARCH PROJECTS
-- -----------------------------------------------------------------------------
create table if not exists public.research_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  domain text default '',
  topic text default '',
  objective text default '',
  research_question text default '',
  description text default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_research_projects_user_id on public.research_projects (user_id);
create index if not exists idx_research_projects_updated_at on public.research_projects (updated_at desc);

create trigger trg_research_projects_updated_at
  before update on public.research_projects
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 3. RESEARCH PAPERS
-- -----------------------------------------------------------------------------
create table if not exists public.research_papers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  -- General Information
  title text not null,
  authors text default '',
  publication_year integer check (publication_year is null or (publication_year >= 1900 and publication_year <= 2100)),
  venue text default '',
  doi text default '',
  publication_url text default '',
  domain text default '',
  keywords text[] not null default '{}',
  abstract text default '',
  research_objective text default '',

  -- Methodology
  methodology text default '',
  algorithms_models text default '',
  experimental_approach text default '',
  evaluation_metrics text default '',

  -- Dataset (paper-level summary; detailed records can also live in dataset_records)
  dataset_name text default '',
  dataset_source text default '',
  dataset_size text default '',
  dataset_size_numeric numeric,
  num_participants integer check (num_participants is null or num_participants >= 0),
  data_type text default '',
  dataset_availability text default '',
  preprocessing_approach text default '',
  data_collection_conditions text default '',

  -- Findings
  main_findings text default '',
  reported_results text default '',
  performance_metrics text default '',
  future_work text default '',

  -- Limitations (strict separation of source vs researcher observation)
  author_limitations text default '',
  researcher_limitations text default '',
  unresolved_problems text default '',

  -- Additional Information
  personal_notes text default '',
  project_relevance text default '',
  status text not null default 'Not Reviewed'
    check (status in ('Not Reviewed', 'Under Review', 'Analysed')),
  is_demo boolean not null default false,

  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_research_papers_user_id on public.research_papers (user_id);
create index if not exists idx_research_papers_year on public.research_papers (publication_year);
create index if not exists idx_research_papers_status on public.research_papers (status);
create index if not exists idx_research_papers_domain on public.research_papers (domain);

create trigger trg_research_papers_updated_at
  before update on public.research_papers
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 4. PROJECT_PAPERS (Many-to-Many Join Table)
-- -----------------------------------------------------------------------------
create table if not exists public.project_papers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.research_projects (id) on delete cascade,
  paper_id uuid not null references public.research_papers (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (project_id, paper_id)
);

create index if not exists idx_project_papers_project_id on public.project_papers (project_id);
create index if not exists idx_project_papers_paper_id on public.project_papers (paper_id);
create index if not exists idx_project_papers_user_id on public.project_papers (user_id);

-- -----------------------------------------------------------------------------
-- 5. LITERATURE NOTES
-- -----------------------------------------------------------------------------
create table if not exists public.literature_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  paper_id uuid not null references public.research_papers (id) on delete cascade,
  category text not null default 'General'
    check (category in ('General', 'Methodology', 'Dataset', 'Limitation', 'Findings')),
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_literature_notes_paper_id on public.literature_notes (paper_id);
create index if not exists idx_literature_notes_user_id on public.literature_notes (user_id);

create trigger trg_literature_notes_updated_at
  before update on public.literature_notes
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 6. PAPER COMPARISONS
-- -----------------------------------------------------------------------------
create table if not exists public.paper_comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.research_projects (id) on delete set null,
  title text not null,
  paper_ids uuid[] not null default '{}',
  observations text default '',
  dimension_notes jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_paper_comparisons_user_id on public.paper_comparisons (user_id);
create index if not exists idx_paper_comparisons_project_id on public.paper_comparisons (project_id);

create trigger trg_paper_comparisons_updated_at
  before update on public.paper_comparisons
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 7. RESEARCH GAPS
-- -----------------------------------------------------------------------------
create table if not exists public.research_gaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.research_projects (id) on delete set null,
  title text not null,
  description text default '',
  related_methodologies text default '',
  related_datasets text default '',
  recurring_limitations text default '',
  why_it_matters text default '',
  proposed_direction text default '',
  potential_contribution text default '',
  confidence_level text not null default 'Moderate'
    check (confidence_level in ('Low', 'Moderate', 'High')),
  status text not null default 'Newly Identified'
    check (status in (
      'Newly Identified',
      'Under Investigation',
      'Validated',
      'Selected for Research',
      'Rejected'
    )),
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_research_gaps_user_id on public.research_gaps (user_id);
create index if not exists idx_research_gaps_project_id on public.research_gaps (project_id);
create index if not exists idx_research_gaps_status on public.research_gaps (status);

create trigger trg_research_gaps_updated_at
  before update on public.research_gaps
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 8. GAP EVIDENCE (Traceability between Research Gaps and Supporting Papers)
-- -----------------------------------------------------------------------------
create table if not exists public.gap_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  gap_id uuid not null references public.research_gaps (id) on delete cascade,
  paper_id uuid not null references public.research_papers (id) on delete cascade,
  evidence_type text not null default 'author_limitation'
    check (evidence_type in (
      'author_limitation',
      'researcher_observation',
      'comparative_inference'
    )),
  excerpt text default '',
  created_at timestamptz not null default timezone('utc', now()),
  unique (gap_id, paper_id, evidence_type)
);

create index if not exists idx_gap_evidence_gap_id on public.gap_evidence (gap_id);
create index if not exists idx_gap_evidence_paper_id on public.gap_evidence (paper_id);
create index if not exists idx_gap_evidence_user_id on public.gap_evidence (user_id);

-- -----------------------------------------------------------------------------
-- 9. DATASET RECORDS
-- -----------------------------------------------------------------------------
create table if not exists public.dataset_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  paper_id uuid references public.research_papers (id) on delete set null,
  project_id uuid references public.research_projects (id) on delete set null,
  name text not null,
  source text default '',
  dataset_size text default '',
  numeric_size numeric check (numeric_size is null or numeric_size >= 0),
  size_unit text default '',
  num_subjects integer check (num_subjects is null or num_subjects >= 0),
  data_type text default '',
  availability text not null default 'Unspecified'
    check (availability in ('Public', 'Restricted', 'Private', 'Upon Request', 'Unspecified')),
  preprocessing_approach text default '',
  collection_conditions text default '',
  notes text default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_dataset_records_user_id on public.dataset_records (user_id);
create index if not exists idx_dataset_records_paper_id on public.dataset_records (paper_id);
create index if not exists idx_dataset_records_project_id on public.dataset_records (project_id);

create trigger trg_dataset_records_updated_at
  before update on public.dataset_records
  for each row execute function public.handle_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.research_projects enable row level security;
alter table public.research_papers enable row level security;
alter table public.project_papers enable row level security;
alter table public.literature_notes enable row level security;
alter table public.paper_comparisons enable row level security;
alter table public.research_gaps enable row level security;
alter table public.gap_evidence enable row level security;
alter table public.dataset_records enable row level security;

-- Profiles: users can only read/insert/update their own profile
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Helper macro pattern applied explicitly to every user-owned table:

-- research_projects
create policy "Users manage own research_projects"
  on public.research_projects for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- research_papers
create policy "Users manage own research_papers"
  on public.research_papers for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- project_papers
create policy "Users manage own project_papers"
  on public.project_papers for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- literature_notes
create policy "Users manage own literature_notes"
  on public.literature_notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- paper_comparisons
create policy "Users manage own paper_comparisons"
  on public.paper_comparisons for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- research_gaps
create policy "Users manage own research_gaps"
  on public.research_gaps for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- gap_evidence
create policy "Users manage own gap_evidence"
  on public.gap_evidence for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- dataset_records
create policy "Users manage own dataset_records"
  on public.dataset_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
