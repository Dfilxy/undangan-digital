create table public.music_library (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 120),
  artist text not null default '' check (length(artist) <= 120),
  storage_path text unique,
  external_url text check (external_url ~ '^https://[^[:space:]]+$' and length(external_url) <= 2048),
  mime_type text check (mime_type in ('audio/mpeg','audio/wav','audio/mp4','audio/ogg')),
  duration_seconds numeric(12,3) check (duration_seconds > 0),
  file_size integer check (file_size between 1 and 15728640),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (storage_path is not null and external_url is null and mime_type is not null
      and duration_seconds is not null and file_size is not null)
    or (storage_path is null and external_url is not null and file_size is null)
  )
);
create trigger music_updated before update on public.music_library
for each row execute function public.touch_updated_at();

create table public.invitation_music_settings (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations(id) on delete cascade,
  music_id uuid references public.music_library(id) on delete restrict,
  enabled boolean not null default false check (not enabled or music_id is not null),
  autoplay boolean not null default true,
  "loop" boolean not null default true,
  volume integer not null default 65 check (volume between 0 and 100),
  start_time numeric(12,3) not null default 0 check (start_time between 0 and 86400),
  fade_in boolean not null default true,
  fade_out boolean not null default true,
  player_position text not null default 'bottom-right'
    check (player_position in ('bottom-right','bottom-left','top-right','top-left')),
  show_player boolean not null default true
);
create index music_associations on public.invitation_music_settings(music_id);

alter table public.music_library enable row level security;
alter table public.invitation_music_settings enable row level security;
revoke all on public.music_library, public.invitation_music_settings from public, anon, authenticated;
grant select on public.music_library, public.invitation_music_settings to authenticated;
grant all on public.music_library, public.invitation_music_settings to service_role;
create policy "Superadmin reads library" on public.music_library for select to authenticated
using (public.is_superadmin());
create policy "Superadmin reads music settings" on public.invitation_music_settings for select to authenticated
using (public.is_superadmin());

-- An anonymous caller can retrieve playback configuration only for an enabled
-- track on a published invitation. Storage paths and external URLs stay server-side.
create function public.published_music(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'music_id', s.music_id, 'enabled', s.enabled, 'autoplay', s.autoplay,
    'loop', s."loop", 'volume', s.volume, 'start_time', s.start_time, 'fade_in', s.fade_in,
    'fade_out', s.fade_out, 'player_position', s.player_position, 'show_player', s.show_player
  )
  from public.invitation_music_settings s
  join public.invitations i on i.id = s.invitation_id
  where i.slug = p_slug and i.status = 'published' and s.enabled
$$;
revoke all on function public.published_music(text) from public;
grant execute on function public.published_music(text) to anon, authenticated;

-- Save content and music atomically, including initial publication.
create function public.save_invitation(p_id uuid, p_content jsonb, p_music jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  saved_id uuid;
  item public.invitations := jsonb_populate_record(null::public.invitations, p_content);
  settings public.invitation_music_settings := jsonb_populate_record(null::public.invitation_music_settings, p_music);
begin
  if not public.is_superadmin() then raise exception 'Forbidden' using errcode = '42501'; end if;
  if p_id is null then
    insert into public.invitations (slug,title,bride,groom,wedding_date,greeting,venue,template,status)
    values (item.slug,item.title,item.bride,item.groom,item.wedding_date,item.greeting,item.venue,item.template,item.status)
    returning id into saved_id;
  else
    update public.invitations set slug=item.slug,title=item.title,bride=item.bride,groom=item.groom,
      wedding_date=item.wedding_date,greeting=item.greeting,venue=item.venue,
      template=item.template,status=item.status
    where id=p_id returning id into saved_id;
  end if;
  if saved_id is null then raise exception 'Invitation not found' using errcode = 'P0002'; end if;
  insert into public.invitation_music_settings
    (invitation_id,music_id,enabled,autoplay,"loop",volume,start_time,fade_in,fade_out,player_position,show_player)
  values (saved_id,settings.music_id,settings.enabled,settings.autoplay,settings."loop",settings.volume,
    settings.start_time,settings.fade_in,settings.fade_out,settings.player_position,settings.show_player)
  on conflict (invitation_id) do update set
    music_id=excluded.music_id, enabled=excluded.enabled, autoplay=excluded.autoplay,
    "loop"=excluded."loop", volume=excluded.volume, start_time=excluded.start_time,
    fade_in=excluded.fade_in, fade_out=excluded.fade_out, player_position=excluded.player_position,
    show_player=excluded.show_player;
  return saved_id;
end;
$$;
revoke all on function public.save_invitation(uuid,jsonb,jsonb) from public;
grant execute on function public.save_invitation(uuid,jsonb,jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('wedding-music','wedding-music',false,15728640,array['audio/mpeg','audio/wav','audio/mp4','audio/ogg']);

create policy "Superadmin uploads own staging tracks" on storage.objects for insert to authenticated
with check (bucket_id = 'wedding-music' and public.is_superadmin()
  and name ~ ('^staging/' || (select auth.uid())::text || '/[a-f0-9-]{36}$'));
create policy "Superadmin reads own staging tracks" on storage.objects for select to authenticated
using (bucket_id = 'wedding-music' and public.is_superadmin()
  and (storage.foldername(name))[1] = 'staging'
  and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "Superadmin clears own staging tracks" on storage.objects for delete to authenticated
using (bucket_id = 'wedding-music' and public.is_superadmin()
  and (storage.foldername(name))[1] = 'staging'
  and (storage.foldername(name))[2] = (select auth.uid())::text);
