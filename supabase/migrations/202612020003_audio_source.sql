create or replace function public.published_music(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'music_id', s.music_id, 'enabled', s.enabled, 'autoplay', s.autoplay,
    'loop', s."loop", 'volume', s.volume, 'start_time', s.start_time, 'fade_in', s.fade_in,
    'fade_out', s.fade_out, 'player_position', s.player_position, 'show_player', s.show_player,
    'stored', m.storage_path is not null
  )
  from public.invitation_music_settings s
  join public.invitations i on i.id = s.invitation_id
  join public.music_library m on m.id = s.music_id
  where i.slug = p_slug and i.status = 'published' and s.enabled
$$;
