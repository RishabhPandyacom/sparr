-- =============================================================================
-- 0010: security hardening (from Supabase's security advisor)
--
--  1. Pin search_path on the three trigger functions that had none.
--  2. Trigger-only functions are not RPC endpoints: revoke EXECUTE from the API
--     roles. Triggers do not need EXECUTE at fire time, so signup is unaffected.
--  3. is_sharing(cid, uid) took any user id, so a signed-in user could ask whether
--     a specific person shares progress in a cohort. It now answers only when the
--     caller belongs to that cohort. The RLS policies that use it are called for
--     cohort members, so they behave the same.
--
-- The cohort helper functions (is_cohort_admin, is_cohort_member, is_sharing) keep
-- EXECUTE for authenticated: RLS policies call them as the querying role, so
-- revoking it would break cohort access. Idempotent.
-- =============================================================================

alter function public.set_updated_at() set search_path = '';
alter function public.touch_updated_at() set search_path = '';
alter function public.prune_resume_versions() set search_path = '';

revoke execute on function public.handle_new_user() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'rls_auto_enable') then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

create or replace function public.is_sharing(cid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.cohort_members me where me.cohort_id = cid and me.user_id = auth.uid()
  ) and exists (
    select 1 from public.cohort_members where cohort_id = cid and user_id = uid and share_progress
  );
$$;

-- Signed-out visitors never need the cohort helpers.
revoke execute on function public.is_cohort_admin(uuid) from public, anon;
revoke execute on function public.is_cohort_member(uuid) from public, anon;
revoke execute on function public.is_sharing(uuid, uuid) from public, anon;
grant execute on function public.is_cohort_admin(uuid) to authenticated, service_role;
grant execute on function public.is_cohort_member(uuid) to authenticated, service_role;
grant execute on function public.is_sharing(uuid, uuid) to authenticated, service_role;
