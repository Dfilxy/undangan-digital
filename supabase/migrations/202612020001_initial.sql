create function public.is_superadmin() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'superadmin', false)
$$;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80
     and slug not in ('admin','api','masuk','templat')),
  title text not null check (length(title) between 1 and 150),
  bride text not null check (length(bride) between 1 and 100),
  groom text not null check (length(groom) between 1 and 100),
  wedding_date date not null,
  greeting text not null default '',
  venue text not null default '',
  template text not null check (template in ('royal-elegance','modern-romance','javanese-heritage')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end;
$$;
create trigger invitation_updated before update on public.invitations
for each row execute function public.touch_updated_at();

alter table public.invitations enable row level security;
revoke all on public.invitations from anon, authenticated;
grant select on public.invitations to anon;
grant select, insert, update, delete on public.invitations to authenticated;
create policy "Read published invitations" on public.invitations for select to anon, authenticated
using (status = 'published');
create policy "Superadmin manages invitations" on public.invitations for all to authenticated
using (public.is_superadmin()) with check (public.is_superadmin());
