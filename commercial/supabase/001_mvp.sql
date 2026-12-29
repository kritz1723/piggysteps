-- Run once on a fresh Supabase project. Do not expose the service role key.
begin;
create table public.savings_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name)<=80),
  updated_at timestamptz not null default now()
);
create table public.savings_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=5000000),
  revision bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.savings_profiles enable row level security;
alter table public.savings_state enable row level security;
create policy profile_own on public.savings_profiles for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy state_own on public.savings_state for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
revoke all on public.savings_profiles,public.savings_state from anon;
grant select,insert,update,delete on public.savings_profiles,public.savings_state to authenticated;

create table public.family_goals (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(trim(name)) between 1 and 80),
 target_cents bigint not null check(target_cents between 1 and 100000000000000),
 start_date date not null, end_date date not null check(end_date>=start_date),
 created_at timestamptz not null default now()
);
create table public.family_members (
 goal_id uuid not null references public.family_goals(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 display_name text not null check(char_length(display_name) between 1 and 80),
 joined_at timestamptz not null default now(),
 primary key(goal_id,user_id)
);
create table public.family_contributions (
 goal_id uuid not null,
 user_id uuid not null,
 saving_date date not null,
 amount_cents bigint not null check(amount_cents between 0 and 100000000000000),
 updated_at timestamptz not null default now(),
 primary key(goal_id,user_id,saving_date),
 foreign key(goal_id,user_id) references public.family_members(goal_id,user_id) on delete cascade
);
create table public.family_invites (
 token uuid primary key default gen_random_uuid(),
 goal_id uuid not null references public.family_goals(id) on delete cascade,
 invited_email text not null check(char_length(invited_email)<=254),
 expires_at timestamptz not null default now()+interval '7 days',
 accepted_at timestamptz
);
alter table public.family_goals enable row level security;
alter table public.family_members enable row level security;
alter table public.family_contributions enable row level security;
alter table public.family_invites enable row level security;
-- A narrowly scoped security-definer function only answers whether the caller belongs to a goal.
create function public.is_family_member(p_goal uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.family_members where goal_id=p_goal and user_id=(select auth.uid()));
$$;
revoke all on function public.is_family_member(uuid) from public,anon;
grant execute on function public.is_family_member(uuid) to authenticated;
create policy family_goals_read on public.family_goals for select to authenticated using (public.is_family_member(id));
create policy family_members_read on public.family_members for select to authenticated using (public.is_family_member(goal_id));
create policy family_contributions_read on public.family_contributions for select to authenticated using (public.is_family_member(goal_id));
create policy family_contributions_insert on public.family_contributions for insert to authenticated with check (
 user_id=(select auth.uid()) and public.is_family_member(goal_id) and exists(select 1 from public.family_goals g where g.id=goal_id and saving_date between g.start_date and g.end_date)
);
create policy family_contributions_update on public.family_contributions for update to authenticated using (user_id=(select auth.uid()) and public.is_family_member(goal_id)) with check (
 user_id=(select auth.uid()) and public.is_family_member(goal_id) and exists(select 1 from public.family_goals g where g.id=goal_id and saving_date between g.start_date and g.end_date)
);
create policy family_contributions_delete on public.family_contributions for delete to authenticated using (user_id=(select auth.uid()) and public.is_family_member(goal_id));
revoke all on public.family_goals,public.family_members,public.family_contributions,public.family_invites from anon,authenticated;
grant select on public.family_goals,public.family_members,public.family_contributions to authenticated;
grant insert,update,delete on public.family_contributions to authenticated;
-- Goal creation and membership happen atomically through restricted RPCs only.
create function public.create_family_goal(p_name text,p_target bigint,p_start date,p_end date,p_display_name text)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); g uuid;
begin
 if u is null then raise exception 'Authentication required'; end if;
 insert into public.family_goals(owner_id,name,target_cents,start_date,end_date)
 values(u,trim(p_name),p_target,p_start,p_end) returning id into g;
 insert into public.family_members(goal_id,user_id,display_name) values(g,u,left(coalesce(nullif(trim(p_display_name),''),'Owner'),80));
 return g;
end $$;
create function public.issue_family_invite(p_goal uuid,p_email text) returns uuid
language plpgsql security definer set search_path='' as $$
declare t uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.family_goals where id=p_goal and owner_id=auth.uid()) then raise exception 'Only the goal owner can invite'; end if;
 if trim(p_email) !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'Invalid email'; end if;
 insert into public.family_invites(goal_id,invited_email) values(p_goal,lower(trim(p_email))) returning token into t;
 return t;
end $$;
create function public.accept_family_invite(p_token uuid,p_display_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); e text; v public.family_invites%rowtype;
begin
 if u is null then raise exception 'Authentication required'; end if;
 select lower(email) into e from auth.users where id=u and email_confirmed_at is not null;
 if e is null then raise exception 'Verify your email first'; end if;
 select * into v from public.family_invites where token=p_token for update;
 if v.token is null or v.expires_at<now() or v.accepted_at is not null or v.invited_email<>e then raise exception 'Invitation invalid, expired or for another email'; end if;
 insert into public.family_members(goal_id,user_id,display_name) values(v.goal_id,u,left(coalesce(nullif(trim(p_display_name),''),'Member'),80)) on conflict do nothing;
 update public.family_invites set accepted_at=now() where token=p_token;
 return v.goal_id;
end $$;
revoke all on function public.create_family_goal(text,bigint,date,date,text),public.issue_family_invite(uuid,text),public.accept_family_invite(uuid,text) from public,anon;
grant execute on function public.create_family_goal(text,bigint,date,date,text),public.issue_family_invite(uuid,text),public.accept_family_invite(uuid,text) to authenticated;
commit;
