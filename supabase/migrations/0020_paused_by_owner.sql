-- Lo que el prestador pausa a propósito no se vuelve a publicar solo al renovar su plan.

alter table listings add column if not exists paused_by_owner boolean not null default false;

-- La marca solo tiene sentido mientras está pausada.
create or replace function clear_paused_by_owner() returns trigger
language plpgsql as $$
begin
  if new.status <> 'paused' then new.paused_by_owner := false; end if;
  return new;
end $$;

-- El nombre hace que corra después de los otros controles de estado.
drop trigger if exists listings_zz_owner_pause on listings;
create trigger listings_zz_owner_pause before insert or update on listings
  for each row execute function clear_paused_by_owner();

-- (igual que en 0018, salvo "and not paused_by_owner")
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
      where provider_id = p_provider and status = 'paused' and not needs_review and not paused_by_owner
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
