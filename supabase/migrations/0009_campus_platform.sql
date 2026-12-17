-- =============================================================================
-- 0009 — Campus & platform (phase 7)
--
--   profiles.onboarded_at / search_stage   first-run questions
--   public_profiles       an opt-in public page at /p/<slug>
--   calendar_feeds        the private token behind a calendar subscription
--   reminder_prefs        what the daily digest includes
--   referral_codes        one invite code per user
--   referrals             who joined with whose code (counted, no reward yet)
--   cohorts               a class, programme or careers team
--   cohort_members        who is in it, and whether they share progress
--   cohort_snapshots      the counts a member chose to share (never raw rows)
--
-- Visibility rules live here, not in the pages:
--   * a public profile is readable by anyone only while is_public is true;
--   * a cohort admin can read a member's snapshot only while that member's
--     share_progress is true. Admins never read applications, notes or
--     contacts: only the counts the member shared.
-- Idempotent like every migration here: safe to re-run.
-- =============================================================================

alter table public.profiles add column if not exists onboarded_at timestamptz;
alter table public.profiles add column if not exists search_stage text
  check (search_stage is null or search_stage in ('exploring', 'applying', 'interviewing', 'deciding'));

-- ── Public profile ──────────────────────────────────────────────────────────
create table if not exists public.public_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  is_public boolean not null default false,
  indexable boolean not null default false,
  display_name text not null check (char_length(display_name) between 1 and 80),
  headline text check (headline is null or char_length(headline) <= 120),
  about text check (about is null or char_length(about) <= 1200),
  location text check (location is null or char_length(location) <= 80),
  skills text[] not null default '{}',
  links jsonb not null default '[]'::jsonb,
  resume_id uuid references public.resumes (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists public_profiles_set_updated_at on public.public_profiles;
create trigger public_profiles_set_updated_at before update on public.public_profiles
  for each row execute function public.set_updated_at();

-- ── Calendar feed ───────────────────────────────────────────────────────────
create table if not exists public.calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  token text not null unique check (char_length(token) >= 24),
  created_at timestamptz not null default now()
);

-- ── Reminder preferences ────────────────────────────────────────────────────
create table if not exists public.reminder_prefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  daily_digest boolean not null default false,
  lead_days smallint not null default 2 check (lead_days between 1 and 7),
  include_followups boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists reminder_prefs_set_updated_at on public.reminder_prefs;
create trigger reminder_prefs_set_updated_at before update on public.reminder_prefs
  for each row execute function public.set_updated_at();

-- ── Referrals ───────────────────────────────────────────────────────────────
create table if not exists public.referral_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9]{6,12}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles (id) on delete cascade,
  referred_id uuid not null unique references public.profiles (id) on delete cascade,
  code text not null,
  created_at timestamptz not null default now(),
  check (referrer_id <> referred_id)
);
create index if not exists referrals_referrer_idx on public.referrals (referrer_id);

-- ── Cohorts ─────────────────────────────────────────────────────────────────
create table if not exists public.cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  school text check (school is null or char_length(school) <= 120),
  invite_code text not null unique check (invite_code ~ '^[A-Z0-9]{6,12}$'),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.cohort_members (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  share_progress boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (cohort_id, user_id)
);
create index if not exists cohort_members_user_idx on public.cohort_members (user_id);

create table if not exists public.cohort_snapshots (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  display_name text not null default '',
  wishlist integer not null default 0 check (wishlist >= 0),
  applied integer not null default 0 check (applied >= 0),
  interviewing integer not null default 0 check (interviewing >= 0),
  offer integer not null default 0 check (offer >= 0),
  rejected integer not null default 0 check (rejected >= 0),
  accepted integer not null default 0 check (accepted >= 0),
  interviews_30d integer not null default 0 check (interviews_30d >= 0),
  practice_30d integer not null default 0 check (practice_30d >= 0),
  last_active_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cohort_id, user_id)
);

-- Membership helpers. SECURITY DEFINER so policies on cohort_members can ask
-- about cohort_members without recursing into themselves.
create or replace function public.is_cohort_member(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.cohort_members where cohort_id = cid and user_id = auth.uid());
$$;

create or replace function public.is_cohort_admin(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.cohort_members where cohort_id = cid and user_id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_sharing(cid uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.cohort_members where cohort_id = cid and user_id = uid and share_progress
  );
$$;

alter table public.public_profiles enable row level security;
alter table public.calendar_feeds enable row level security;
alter table public.reminder_prefs enable row level security;
alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
alter table public.cohorts enable row level security;
alter table public.cohort_members enable row level security;
alter table public.cohort_snapshots enable row level security;

drop policy if exists "public_profiles_owner_all" on public.public_profiles;
create policy "public_profiles_owner_all" on public.public_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Anyone may read a profile its owner has published, and nothing else.
drop policy if exists "public_profiles_select_published" on public.public_profiles;
create policy "public_profiles_select_published" on public.public_profiles
  for select using (is_public = true);

drop policy if exists "calendar_feeds_owner_all" on public.calendar_feeds;
create policy "calendar_feeds_owner_all" on public.calendar_feeds
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reminder_prefs_owner_all" on public.reminder_prefs;
create policy "reminder_prefs_owner_all" on public.reminder_prefs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "referral_codes_owner_all" on public.referral_codes;
create policy "referral_codes_owner_all" on public.referral_codes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Claims are written by the API with the service role; people may only read.
drop policy if exists "referrals_select_own" on public.referrals;
create policy "referrals_select_own" on public.referrals
  for select using (auth.uid() = referrer_id or auth.uid() = referred_id);

-- Cohorts and memberships are created and joined through the API (service
-- role: a join code has to be looked up by someone who is not yet a member).
drop policy if exists "cohorts_select_members" on public.cohorts;
create policy "cohorts_select_members" on public.cohorts
  for select using (public.is_cohort_member(id));
drop policy if exists "cohorts_update_admin" on public.cohorts;
create policy "cohorts_update_admin" on public.cohorts
  for update using (public.is_cohort_admin(id)) with check (public.is_cohort_admin(id));
drop policy if exists "cohorts_delete_admin" on public.cohorts;
create policy "cohorts_delete_admin" on public.cohorts
  for delete using (public.is_cohort_admin(id));

drop policy if exists "cohort_members_select" on public.cohort_members;
create policy "cohort_members_select" on public.cohort_members
  for select using (auth.uid() = user_id or public.is_cohort_admin(cohort_id));
drop policy if exists "cohort_members_update_self" on public.cohort_members;
create policy "cohort_members_update_self" on public.cohort_members
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "cohort_members_delete" on public.cohort_members;
create policy "cohort_members_delete" on public.cohort_members
  for delete using (auth.uid() = user_id or public.is_cohort_admin(cohort_id));

-- A member's snapshot: its owner always; a cohort admin only while the member shares.
drop policy if exists "cohort_snapshots_select" on public.cohort_snapshots;
create policy "cohort_snapshots_select" on public.cohort_snapshots
  for select using (
    auth.uid() = user_id
    or (public.is_cohort_admin(cohort_id) and public.is_sharing(cohort_id, user_id))
  );
drop policy if exists "cohort_snapshots_write_own" on public.cohort_snapshots;
create policy "cohort_snapshots_write_own" on public.cohort_snapshots
  for all using (auth.uid() = user_id and public.is_cohort_member(cohort_id))
  with check (auth.uid() = user_id and public.is_cohort_member(cohort_id));

-- Grants (RLS alone is not enough: see AGENTS.md §3).
-- 0003 sets default privileges that hand every new table to every API role, so
-- start from nothing: the column-level grants below only restrict anything
-- once the table-wide ones are gone.
revoke all on public.public_profiles, public.calendar_feeds, public.reminder_prefs,
  public.referral_codes, public.referrals, public.cohorts, public.cohort_members,
  public.cohort_snapshots from anon, authenticated;
grant all on public.public_profiles to authenticated, service_role;
grant select on public.public_profiles to anon;
grant all on public.calendar_feeds to authenticated, service_role;
grant all on public.reminder_prefs to authenticated, service_role;
grant all on public.referral_codes to authenticated, service_role;
grant select on public.referrals to authenticated;
grant all on public.referrals to service_role;
grant select on public.cohorts to authenticated;
grant update (name, school, invite_code) on public.cohorts to authenticated;
grant delete on public.cohorts to authenticated;
grant all on public.cohorts to service_role;
-- Members may change only their own share flag; role and cohort stay fixed.
grant select, delete on public.cohort_members to authenticated;
grant update (share_progress) on public.cohort_members to authenticated;
grant all on public.cohort_members to service_role;
grant all on public.cohort_snapshots to authenticated, service_role;
