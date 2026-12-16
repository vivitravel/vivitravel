-- Videos adicionales por publicación. El primero sigue en video_url; el resto, acá.
-- El tope lo da el plan (max_videos_per_listing): Básico 1, Premium 2, Pro 3.
alter table listings add column if not exists extra_video_urls text[] not null default '{}';

create or replace function enforce_video_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  pl plans%rowtype;
  new_count int;
  old_count int := 0;
begin
  if auth.uid() is null or is_admin() or new.provider_id is null then return new; end if;

  new_count := (case when coalesce(new.video_url, '') <> '' then 1 else 0 end) + coalesce(cardinality(new.extra_video_urls), 0);
  if tg_op = 'UPDATE' then
    old_count := (case when coalesce(old.video_url, '') <> '' then 1 else 0 end) + coalesce(cardinality(old.extra_video_urls), 0);
  end if;
  -- Quien bajó de plan conserva lo que ya tenía: solo se frena el que agrega.
  if new_count <= old_count then return new; end if;

  pl := provider_plan(new.provider_id);
  if pl.id is null then
    select * into pl from plans where is_free limit 1;
  end if;
  if new_count > coalesce(pl.max_videos_per_listing, 0) then
    raise exception 'Tu plan permite hasta % video(s) por publicación', coalesce(pl.max_videos_per_listing, 0);
  end if;
  return new;
end $$;

drop trigger if exists listings_video_limit_guard on listings;
create trigger listings_video_limit_guard before insert or update of video_url, extra_video_urls on listings
  for each row execute function enforce_video_limit();
