-- =============================================================================
-- 0008 — Network, offers, insight (phase 6)
--
--   contacts              people in the user's job search: recruiters, referrers…
--   contact_touches       logged conversations with a contact (the follow-up clock)
--   application_contacts  who is involved in which job, and how
--   offers                offers to compare, optionally tied to a job
--
-- All owner-only. Written through the Python API, which checks that every
-- linked job or contact belongs to the caller (foreign-key checks bypass RLS).
-- Insights are computed in the app from existing rows: no table of their own.
-- Idempotent like every migration here: safe to re-run.
-- =============================================================================

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  company text check (company is null or char_length(company) <= 120),
  title text check (title is null or char_length(title) <= 120),
  email text check (email is null or char_length(email) <= 200),
  phone text check (phone is null or char_length(phone) <= 40),
  linkedin_url text check (linkedin_url is null or char_length(linkedin_url) <= 300),
  relationship text not null default 'other'
    check (relationship in ('recruiter', 'hiring_manager', 'referral', 'alumni', 'peer', 'mentor', 'other')),
  how_met text check (how_met is null or char_length(how_met) <= 200),
  cadence_days smallint check (cadence_days is null or cadence_days between 1 and 365),
  follow_up_on date,
  notes text check (notes is null or char_length(notes) <= 4000),
  tags text[] not null default '{}',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists contacts_user_idx on public.contacts (user_id, updated_at desc);

drop trigger if exists contacts_set_updated_at on public.contacts;
create trigger contacts_set_updated_at before update on public.contacts
  for each row execute function public.set_updated_at();

create table if not exists public.contact_touches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  application_id uuid references public.applications (id) on delete set null,
  kind text not null
    check (kind in ('message', 'email', 'call', 'meeting', 'coffee', 'referral_ask', 'note')),
  direction text check (direction is null or direction in ('out', 'in')),
  summary text not null default '' check (char_length(summary) <= 2000),
  occurs_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists contact_touches_user_idx on public.contact_touches (user_id, occurs_on desc);
create index if not exists contact_touches_contact_idx on public.contact_touches (contact_id, occurs_on desc);

create table if not exists public.application_contacts (
  application_id uuid not null references public.applications (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'other'
    check (role in ('referrer', 'recruiter', 'hiring_manager', 'interviewer', 'other')),
  created_at timestamptz not null default now(),
  primary key (application_id, contact_id)
);
create index if not exists application_contacts_user_idx on public.application_contacts (user_id);
create index if not exists application_contacts_contact_idx on public.application_contacts (contact_id);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid references public.applications (id) on delete set null,
  company text not null check (char_length(company) between 1 and 120),
  role text not null check (char_length(role) between 1 and 120),
  currency text not null default 'AUD' check (currency ~ '^[A-Z]{3}$'),
  base_salary integer check (base_salary is null or base_salary between 0 and 5000000),
  bonus integer check (bonus is null or bonus between 0 and 5000000),
  equity_total integer check (equity_total is null or equity_total between 0 and 50000000),
  vesting_years smallint check (vesting_years is null or vesting_years between 1 and 10),
  sign_on integer check (sign_on is null or sign_on between 0 and 5000000),
  relocation integer check (relocation is null or relocation between 0 and 5000000),
  benefits_value integer check (benefits_value is null or benefits_value between 0 and 5000000),
  pto_days smallint check (pto_days is null or pto_days between 0 and 120),
  work_mode text check (work_mode is null or work_mode in ('onsite', 'hybrid', 'remote')),
  start_on date,
  decide_by date,
  status text not null default 'pending'
    check (status in ('pending', 'negotiating', 'accepted', 'declined')),
  ratings jsonb not null default '{}'::jsonb,
  notes text check (notes is null or char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists offers_user_idx on public.offers (user_id, created_at desc);

drop trigger if exists offers_set_updated_at on public.offers;
create trigger offers_set_updated_at before update on public.offers
  for each row execute function public.set_updated_at();

alter table public.contacts enable row level security;
alter table public.contact_touches enable row level security;
alter table public.application_contacts enable row level security;
alter table public.offers enable row level security;

drop policy if exists "contacts_owner_all" on public.contacts;
create policy "contacts_owner_all" on public.contacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "contact_touches_owner_all" on public.contact_touches;
create policy "contact_touches_owner_all" on public.contact_touches
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "application_contacts_owner_all" on public.application_contacts;
create policy "application_contacts_owner_all" on public.application_contacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "offers_owner_all" on public.offers;
create policy "offers_owner_all" on public.offers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Grants (RLS alone is not enough: see AGENTS.md §3).
grant all on public.contacts to authenticated, service_role;
grant all on public.contact_touches to authenticated, service_role;
grant all on public.application_contacts to authenticated, service_role;
grant all on public.offers to authenticated, service_role;
