-- Correcciones de seguridad detectadas en la auditoría del 10/12/2026.
-- 1) Un prestador podía publicar sin revisión ni plan marcando is_editorial, y destacarse solo.
-- 2) Un prestador aprobado no podía editar su perfil (la política exigía approved = false).
-- 3) Un prestador podía borrar su negocio y crearlo de nuevo para repetir la prueba gratis.
-- 4) Aprobar una publicación desde el panel (service role) no aprobaba al prestador.
-- 5) expire_subscriptions() podía ejecutarla cualquiera.

-- ---------- Prestadores: el dueño lee, crea y edita; no borra ni se aprueba ----------
drop policy providers_owner on providers;
create policy providers_owner_read on providers for select using (owner_id = auth.uid());
create policy providers_owner_insert on providers for insert
  with check (owner_id = auth.uid() and approved = false);
create policy providers_owner_update on providers for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy providers_admin on providers for all using (is_admin()) with check (is_admin());

create or replace function protect_provider_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then
    new.approved := old.approved;
    new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
create trigger providers_protect_fields before update on providers
  for each row execute function protect_provider_fields();

-- ---------- Publicaciones: campos reservados al admin ----------
create or replace function enforce_listing_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  prov providers%rowtype;
begin
  -- Admin, service role y tareas internas: sin restricciones
  if auth.uid() is null or is_admin() then
    return new;
  end if;

  -- Un prestador no puede marcar una publicación como editorial ni destacada
  if tg_op = 'INSERT' then
    new.is_editorial := false;
    new.featured := false;
  else
    new.is_editorial := old.is_editorial;
    new.featured := old.featured;
  end if;

  if new.provider_id is null then
    raise exception 'La publicación necesita un prestador';
  end if;

  select * into prov from providers where id = new.provider_id;

  if new.status = 'published' then
    if prov.approved and provider_has_active_plan(prov.id) then
      null;
    elsif tg_op = 'UPDATE' and old.status = 'published' and prov.approved then
      new.status := 'paused';
    else
      new.status := 'in_review';
    end if;
  end if;

  if new.status in ('paused', 'rejected') and tg_op = 'UPDATE' and old.status is distinct from new.status then
    if old.status in ('paused', 'rejected') then
      new.status := 'in_review';
    end if;
  end if;

  return new;
end $$;

-- ---------- Aprobar la primera publicación aprueba al prestador (también desde el panel) ----------
create or replace function approve_provider_on_publish() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'published'
    and (tg_op = 'INSERT' or old.status is distinct from 'published')
    and (auth.uid() is null or is_admin())
    and new.provider_id is not null
  then
    update providers set approved = true where id = new.provider_id;
  end if;
  return new;
end $$;

-- ---------- El vencimiento de planes solo lo ejecuta el servidor ----------
revoke execute on function expire_subscriptions() from public, anon, authenticated;
grant execute on function expire_subscriptions() to service_role;
