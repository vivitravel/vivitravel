-- Correcciones de seguridad (parte 1: solo agrega, se puede aplicar antes de publicar el código).
-- 1) Las rutas compartidas se leen con una función que exige el token. La parte 2 (0019)
--    quita la lectura pública directa, que permitía listarlas todas.
-- 2) Lo que el admin rechazó o pausó no lo puede volver a publicar el prestador sin revisión.

create or replace function get_shared_trip(p_token text) returns jsonb
language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'id', t.id,
    'title', t.title,
    'is_public', t.is_public,
    'share_token', t.share_token,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', i.id, 'day', i.day, 'position', i.position,
               'time_note', i.time_note, 'note', i.note, 'listing_id', i.listing_id
             ) order by i.day, i.position)
      from trip_items i where i.trip_id = t.id
    ), '[]'::jsonb)
  )
  from trips t
  where t.share_token = p_token and t.is_public and not is_suspended(t.user_id);
$$;
revoke execute on function get_shared_trip(text) from public;
grant execute on function get_shared_trip(text) to anon, authenticated;

alter table listings add column if not exists needs_review boolean not null default false;
update listings set needs_review = true where status = 'rejected';

create or replace function enforce_listing_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Admin y servidor: rechazar marca la publicación, publicarla la libera.
  -- (Al pausar desde el panel, la marca la pone la aplicación: el vencimiento de un plan también pausa.)
  if auth.uid() is null or is_admin() then
    if new.status = 'rejected' then
      new.needs_review := true;
    elsif new.status = 'published' then
      new.needs_review := false;
    end if;
    return new;
  end if;

  -- El prestador no toca la marca, y con ella puesta solo puede pedir revisión.
  if tg_op = 'INSERT' then
    new.needs_review := false;
  else
    new.needs_review := old.needs_review;
  end if;
  if new.needs_review and new.status = 'published' then
    new.status := 'in_review';
  end if;
  return new;
end $$;

-- El nombre hace que corra después de listings_status_guard.
drop trigger if exists listings_z_review on listings;
create trigger listings_z_review before insert or update on listings
  for each row execute function enforce_listing_review();

-- Renovar un plan reactiva lo pausado por vencimiento, no lo que el admin pausó o rechazó.
-- (igual que en 0015, salvo "and not needs_review")
create or replace function admin_assign_plan(
  p_provider uuid,
  p_plan uuid,
  p_months int,
  p_amount numeric default null,
  p_paid_at date default null,
  p_method text default null,
  p_reference text default null,
  p_notes text default null,
  p_reactivate boolean default true
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  pl plans%rowtype;
  prov providers%rowtype;
  current_sub subscriptions%rowtype;
  had_featured boolean := false;
  base timestamptz := now();
  expires timestamptz;
  reactivated int := 0;
  active_count int;
  free_slots int;
begin
  if not is_admin() then
    raise exception 'Solo el administrador puede asignar planes';
  end if;

  select * into prov from providers where id = p_provider for update;
  if not found then raise exception 'El prestador no existe'; end if;
  select * into pl from plans where id = p_plan;
  if not found then raise exception 'El plan no existe'; end if;
  if not pl.is_free and (p_months is null or p_months < 1 or p_months > 36) then
    raise exception 'La duración tiene que ser de 1 a 36 meses';
  end if;

  select * into current_sub from subscriptions
  where provider_id = p_provider and status = 'active'
  order by created_at desc limit 1;

  if current_sub.id is not null then
    select includes_featured into had_featured from plans where id = current_sub.plan_id;
    -- Renovación anticipada del mismo plan: los meses se suman al vencimiento actual
    if current_sub.plan_id = pl.id and current_sub.expires_at > now() and not pl.is_free then
      base := current_sub.expires_at;
    end if;
  end if;

  if pl.is_free then
    expires := now() + make_interval(days => coalesce(pl.trial_days, 30));
  else
    expires := base + make_interval(months => p_months);
  end if;

  update subscriptions set status = 'expired' where provider_id = p_provider and status = 'active';

  insert into subscriptions (provider_id, plan_id, status, starts_at, expires_at, amount_ars, paid_at,
                             payment_method, payment_reference, notes, validated_by, validated_at)
  values (p_provider, p_plan, 'active', now(), expires, p_amount, p_paid_at,
          nullif(trim(p_method), ''), nullif(trim(p_reference), ''), nullif(trim(p_notes), ''),
          auth.uid(), now());

  -- Volver a publicar lo que estaba pausado, hasta el tope del plan nuevo
  if p_reactivate then
    select count(*) into active_count from listings
    where provider_id = p_provider and status in ('published', 'in_review');
    free_slots := greatest(coalesce(pl.max_listings, 0) - active_count, 0);

    with chosen as (
      select id from listings
      where provider_id = p_provider and status = 'paused' and not needs_review
      order by updated_at desc
      limit free_slots
    )
    update listings set status = case when prov.approved then 'published'::listing_status else 'in_review'::listing_status end
    where id in (select id from chosen);
    get diagnostics reactivated = row_count;
  end if;

  -- El destacado acompaña al plan
  if pl.includes_featured then
    update listings set featured = true where provider_id = p_provider;
  elsif coalesce(had_featured, false) then
    update listings set featured = false where provider_id = p_provider;
  end if;

  select count(*) into active_count from listings
  where provider_id = p_provider and status in ('published', 'in_review');

  return jsonb_build_object(
    'expires_at', expires,
    'reactivated', reactivated,
    'over_limit', greatest(active_count - coalesce(pl.max_listings, 0), 0)
  );
end $$;

-- Suspender una cuenta deja sus publicaciones marcadas: al reactivarla las revisa el admin.
-- (igual que en 0016, salvo "needs_review = true")
create or replace function admin_set_user_suspended(p_user uuid, p_suspended boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  target profiles%rowtype;
  paused_count int := 0;
begin
  if not is_admin() or is_suspended(auth.uid()) then
    raise exception 'Solo el administrador puede suspender cuentas';
  end if;
  if p_user = auth.uid() then
    raise exception 'No podés suspender tu propia cuenta';
  end if;

  select * into target from profiles where id = p_user;
  if not found then raise exception 'La cuenta no existe'; end if;
  if p_suspended and target.role = 'admin' then
    raise exception 'Primero quitale el rol de administrador';
  end if;

  if p_suspended then
    update profiles set suspended_at = now() where id = p_user;
    update auth.users set banned_until = now() + interval '100 years' where id = p_user;
    delete from auth.sessions where user_id = p_user;

    update listings set status = 'paused', featured = false, needs_review = true
    where provider_id in (select id from providers where owner_id = p_user)
      and status in ('published', 'in_review');
    get diagnostics paused_count = row_count;
  else
    update profiles set suspended_at = null where id = p_user;
    update auth.users set banned_until = null where id = p_user;
  end if;

  return jsonb_build_object('paused', paused_count);
end $$;
