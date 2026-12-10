-- Suspender y reactivar cuentas desde el panel de administración.
-- Suspender: no puede volver a entrar, se cierran sus sesiones y se pausan sus publicaciones.

alter table profiles add column if not exists suspended_at timestamptz;

create or replace function is_suspended(p_user uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = p_user and suspended_at is not null);
$$;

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

    update listings set status = 'paused', featured = false
    where provider_id in (select id from providers where owner_id = p_user)
      and status in ('published', 'in_review');
    get diagnostics paused_count = row_count;
  else
    update profiles set suspended_at = null where id = p_user;
    update auth.users set banned_until = null where id = p_user;
  end if;

  return jsonb_build_object('paused', paused_count);
end $$;

revoke execute on function admin_set_user_suspended(uuid, boolean) from public, anon;
grant execute on function admin_set_user_suspended(uuid, boolean) to authenticated;

-- Nadie se quita la suspensión a sí mismo
create or replace function protect_suspension() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.suspended_at is distinct from old.suspended_at
     and auth.uid() is not null
     and (not is_admin() or auth.uid() = old.id) then
    new.suspended_at := old.suspended_at;
  end if;
  return new;
end $$;
create trigger profiles_protect_suspension before update on profiles
  for each row execute function protect_suspension();

-- Una sesión que todavía no venció tampoco puede publicar ni modificar publicaciones.
-- (el nombre hace que corra antes que el resto de los triggers de listings)
create or replace function block_suspended_writes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and is_suspended(auth.uid()) then
    raise exception 'Tu cuenta está suspendida';
  end if;
  return new;
end $$;
create trigger listings_aa_block_suspended before insert or update on listings
  for each row execute function block_suspended_writes();
create trigger providers_aa_block_suspended before insert or update on providers
  for each row execute function block_suspended_writes();

-- Un administrador suspendido deja de ser administrador
create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and suspended_at is null);
$$;

-- Nunca queda la plataforma sin administradores, ni se hace admin a una cuenta suspendida
create or replace function guard_admin_accounts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'admin' and old.role is distinct from 'admin' and new.suspended_at is not null then
    raise exception 'Primero reactivá la cuenta';
  end if;
  if old.role = 'admin' and new.role is distinct from 'admin'
     and not exists (select 1 from profiles where role = 'admin' and suspended_at is null and id <> old.id) then
    raise exception 'Tiene que quedar al menos un administrador';
  end if;
  return new;
end $$;
create trigger profiles_guard_admins before update on profiles
  for each row execute function guard_admin_accounts();

-- Las publicaciones de una cuenta suspendida no vuelven a publicarse, las cambie quien las cambie
-- (por ejemplo, al asignarle un plan). El nombre hace que corra después del resto de los triggers.
create or replace function keep_suspended_listings_paused() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from providers p where p.id = new.provider_id and is_suspended(p.owner_id)) then
    if new.status in ('published', 'in_review') then
      new.status := 'paused';
    end if;
    new.featured := false;
  end if;
  return new;
end $$;
create trigger listings_zzz_suspended_paused before insert or update on listings
  for each row execute function keep_suspended_listings_paused();

-- Una sesión que todavía no venció no puede escribir en ninguna tabla ni subir archivos.
-- Son políticas restrictivas: se suman a las que ya existen.
do $$
declare
  t text;
begin
  foreach t in array array[
    'public.profiles', 'public.providers', 'public.listings', 'public.listing_media',
    'public.listing_attribute_values', 'public.favorites', 'public.trips', 'public.trip_items', 'storage.objects'
  ] loop
    execute format('create policy suspended_no_insert on %s as restrictive for insert to authenticated with check (not public.is_suspended(auth.uid()))', t);
    execute format('create policy suspended_no_update on %s as restrictive for update to authenticated using (not public.is_suspended(auth.uid()))', t);
    execute format('create policy suspended_no_delete on %s as restrictive for delete to authenticated using (not public.is_suspended(auth.uid()))', t);
  end loop;
end $$;

-- Las rutas compartidas de una cuenta suspendida dejan de verse
create policy suspended_trips_hidden on trips as restrictive for select using (not is_suspended(user_id));
