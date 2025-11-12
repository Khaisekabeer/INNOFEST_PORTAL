-- Supabase schema for Innofest Portal
-- Single file: schema, helper function, RLS policies, storage buckets/policies

-- Extension
create extension if not exists pgcrypto;

-- Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'leader',
  created_at timestamp with time zone default now()
);

-- Ensure email column exists for existing deployments
alter table public.profiles add column if not exists email text;

create table if not exists public.teams (
  id bigserial primary key,
  name text not null,
  description text,
  leader_id uuid not null references auth.users(id) on delete cascade,
  image_path text,
  ppt_path text,
  is_public boolean not null default true,
  created_at timestamp with time zone default now()
);

create table if not exists public.team_members (
  id bigserial primary key,
  team_id bigint not null references public.teams(id) on delete cascade,
  full_name text not null,
  email text
);

create table if not exists public.room_allocations (
  team_id bigint primary key references public.teams(id) on delete cascade,
  room_number text not null,
  allocated_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.room_allocations enable row level security;

-- Helper: admin check (avoid recursion)
create or replace function public.is_admin(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = p_uid and role = 'admin'
  );
$$;

grant execute on function public.is_admin(uuid) to anon, authenticated, service_role;

-- Policies (use (select auth.uid()))
-- Profiles
drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin" on public.profiles
  for select using (
    id = (select auth.uid())
    or public.is_admin((select auth.uid()))
  );

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles
  for insert with check (id = (select auth.uid()));

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles
  for update using (id = (select auth.uid()));

-- Teams
drop policy if exists "teams_select_public" on public.teams;
create policy "teams_select_public" on public.teams
  for select using (
    is_public = true
    or leader_id = (select auth.uid())
    or public.is_admin((select auth.uid()))
  );

drop policy if exists "teams_insert_leader" on public.teams;
create policy "teams_insert_leader" on public.teams
  for insert with check (leader_id = (select auth.uid()));

drop policy if exists "teams_update_leader_or_admin" on public.teams;
create policy "teams_update_leader_or_admin" on public.teams
  for update using (
    leader_id = (select auth.uid())
    or public.is_admin((select auth.uid()))
  );

drop policy if exists "teams_delete_admin" on public.teams;
create policy "teams_delete_admin" on public.teams
  for delete using (public.is_admin((select auth.uid())));

-- Team members
drop policy if exists "team_members_select" on public.team_members;
create policy "team_members_select" on public.team_members
  for select using (
    exists (
      select 1 from public.teams t
      where t.id = team_members.team_id
        and (
          t.is_public = true
          or t.leader_id = (select auth.uid())
          or public.is_admin((select auth.uid()))
        )
    )
  );

drop policy if exists "team_members_modify_leader_or_admin" on public.team_members;
create policy "team_members_modify_leader_or_admin" on public.team_members
  for all using (
    exists (
      select 1 from public.teams t
      where t.id = team_members.team_id
        and (
          t.leader_id = (select auth.uid())
          or public.is_admin((select auth.uid()))
        )
    )
  )
  with check (
    exists (
      select 1 from public.teams t
      where t.id = team_members.team_id
        and (
          t.leader_id = (select auth.uid())
          or public.is_admin((select auth.uid()))
        )
    )
  );

-- Room allocations
drop policy if exists "room_allocations_select" on public.room_allocations;
create policy "room_allocations_select" on public.room_allocations
  for select using (
    exists (
      select 1 from public.teams t
      where t.id = room_allocations.team_id
        and (
          t.is_public = true
          or t.leader_id = (select auth.uid())
          or public.is_admin((select auth.uid()))
        )
    )
  );

drop policy if exists "room_allocations_upsert_admin" on public.room_allocations;
create policy "room_allocations_upsert_admin" on public.room_allocations
  for all using (public.is_admin((select auth.uid())))
  with check (public.is_admin((select auth.uid())));

-- Trigger to auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles(id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(public.profiles.full_name, excluded.full_name);
  return new;
end;
$$ language plpgsql security definer;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'on_auth_user_created'
  ) then
    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.handle_new_user();
  end if;
end$$;

-- Trigger: when a team is created, automatically add leader as a member
create or replace function public.add_leader_as_member()
returns trigger as $$
declare
  leader_name text;
  leader_email text;
begin
  select p.full_name, p.email into leader_name, leader_email from public.profiles p where p.id = new.leader_id;
  insert into public.team_members(team_id, full_name, email)
  values (new.id, coalesce(leader_name, 'Team Leader'), leader_email);
  return new;
end;
$$ language plpgsql security definer;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'on_team_created_add_leader'
  ) then
    create trigger on_team_created_add_leader
      after insert on public.teams
      for each row execute function public.add_leader_as_member();
  end if;
end$$;

-- Storage buckets
insert into storage.buckets (id, name, public) values ('team-images','team-images', true)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('team-ppts','team-ppts', false)
  on conflict (id) do nothing;

-- Storage policies
drop policy if exists "Public read team images" on storage.objects;
create policy "Public read team images" on storage.objects
  for select using (bucket_id = 'team-images');

drop policy if exists "Upload team images by leader" on storage.objects;
create policy "Upload team images by leader" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'team-images' and
    exists (
      select 1 from public.teams t
      where t.leader_id = (select auth.uid())
        and left(name, length('team-'||t.id||'/')) = ('team-'||t.id||'/')
    )
  );

drop policy if exists "Upload PPT by leader" on storage.objects;
create policy "Upload PPT by leader" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'team-ppts' and
    exists (
      select 1 from public.teams t
      where t.leader_id = (select auth.uid())
        and left(name, length('team-'||t.id||'/')) = ('team-'||t.id||'/')
    )
  );

drop policy if exists "Read PPT by leader or admin" on storage.objects;
create policy "Read PPT by leader or admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'team-ppts' and (
      exists (
        select 1 from public.teams t
        where t.leader_id = (select auth.uid())
          and left(name, length('team-'||t.id||'/')) = ('team-'||t.id||'/')
      ) or public.is_admin((select auth.uid()))
    )
  );
