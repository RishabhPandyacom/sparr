-- =============================================================================
-- 0007 — Interview lab (phase 5)
--
--   stories            the user's STAR story bank, optionally tied to a job
--   practice_attempts  answers given in the practice room, with their rubric
--
-- Both owner-only. Written through the Python API, which checks that a linked
-- job or story belongs to the caller (foreign-key checks bypass RLS).
-- Idempotent like every migration here: safe to re-run.
-- =============================================================================

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid references public.applications (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  situation text not null default '' check (char_length(situation) <= 2000),
  task text not null default '' check (char_length(task) <= 2000),
  action text not null default '' check (char_length(action) <= 4000),
  result text not null default '' check (char_length(result) <= 2000),
  competencies text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists stories_user_idx on public.stories (user_id, updated_at desc);

drop trigger if exists stories_set_updated_at on public.stories;
create trigger stories_set_updated_at before update on public.stories
  for each row execute function public.set_updated_at();

create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid references public.applications (id) on delete set null,
  story_id uuid references public.stories (id) on delete set null,
  question_id text not null check (char_length(question_id) <= 60),
  question_text text not null check (char_length(question_text) <= 400),
  competency text,
  mode text not null check (mode in ('typed', 'spoken')),
  answer_text text not null default '' check (char_length(answer_text) <= 8000),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 0 and 1800),
  score smallint not null check (score between 0 and 100),
  metrics jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists practice_attempts_user_idx on public.practice_attempts (user_id, created_at desc);

alter table public.stories enable row level security;
alter table public.practice_attempts enable row level security;

drop policy if exists "stories_owner_all" on public.stories;
create policy "stories_owner_all" on public.stories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "practice_attempts_owner_all" on public.practice_attempts;
create policy "practice_attempts_owner_all" on public.practice_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Grants (RLS alone is not enough: see AGENTS.md §3).
grant all on public.stories to authenticated, service_role;
grant all on public.practice_attempts to authenticated, service_role;
