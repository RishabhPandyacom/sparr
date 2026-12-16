-- =============================================================================
-- 0006 — Job workspace (phase 3)
--
-- Every job is a record. `applications` gains the fields a real search needs,
-- and three owner-only tables hang off it:
--   application_events  timeline: activity log + interview rounds
--   application_tasks   to-dos, optionally tied to a job
--   application_views   saved table filters
--
-- Idempotent like every migration here: safe to re-run.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- applications: richer record
-- ---------------------------------------------------------------------------
alter table public.applications
  add column if not exists job_description text,
  add column if not exists work_mode text,
  add column if not exists source text,
  add column if not exists salary_min integer,
  add column if not exists salary_max integer,
  add column if not exists currency text,
  add column if not exists deadline date,
  add column if not exists priority smallint not null default 0,
  add column if not exists tags text[] not null default '{}',
  add column if not exists resume_id uuid references public.resumes (id) on delete set null,
  add column if not exists cover_letter_id uuid references public.cover_letters (id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'applications_work_mode_check') then
    alter table public.applications add constraint applications_work_mode_check
      check (work_mode is null or work_mode in ('onsite', 'hybrid', 'remote'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'applications_priority_check') then
    alter table public.applications add constraint applications_priority_check
      check (priority between 0 and 3);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'applications_salary_check') then
    alter table public.applications add constraint applications_salary_check
      check (salary_min is null or salary_max is null or salary_min <= salary_max);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'applications_jd_length') then
    alter table public.applications add constraint applications_jd_length
      check (job_description is null or char_length(job_description) <= 20000);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- application_events: one timeline per job
--   kind = 'created' | 'status' | 'note' | 'interview' | 'task' | 'edit'
--   occurs_at is when it happens (an interview round can be in the future);
--   created_at is when it was logged.
-- ---------------------------------------------------------------------------
create table if not exists public.application_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid not null references public.applications (id) on delete cascade,
  kind text not null check (kind in ('created', 'status', 'note', 'interview', 'task', 'edit')),
  title text not null check (char_length(title) <= 200),
  body text check (body is null or char_length(body) <= 4000),
  occurs_at timestamptz not null default now(),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists application_events_app_idx
  on public.application_events (application_id, occurs_at desc);
create index if not exists application_events_user_kind_idx
  on public.application_events (user_id, kind, occurs_at);

-- ---------------------------------------------------------------------------
-- application_tasks
-- ---------------------------------------------------------------------------
create table if not exists public.application_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid references public.applications (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  due_on date,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists application_tasks_user_idx
  on public.application_tasks (user_id, done_at, due_on);

drop trigger if exists application_tasks_touch on public.application_tasks;
create trigger application_tasks_touch before update on public.application_tasks
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- application_views: saved filters for the table view (query = URL search)
-- ---------------------------------------------------------------------------
create table if not exists public.application_views (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  query text not null check (char_length(query) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists application_views_user_idx on public.application_views (user_id);

-- ---------------------------------------------------------------------------
-- Row Level Security: owners only, for every operation.
-- ---------------------------------------------------------------------------
alter table public.application_events enable row level security;
alter table public.application_tasks enable row level security;
alter table public.application_views enable row level security;

drop policy if exists "application_events_owner_all" on public.application_events;
create policy "application_events_owner_all" on public.application_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "application_tasks_owner_all" on public.application_tasks;
create policy "application_tasks_owner_all" on public.application_tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "application_views_owner_all" on public.application_views;
create policy "application_views_owner_all" on public.application_views
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Grants (RLS alone is not enough: see AGENTS.md §3).
grant all on public.application_events to authenticated, service_role;
grant all on public.application_tasks to authenticated, service_role;
grant all on public.application_views to authenticated, service_role;
