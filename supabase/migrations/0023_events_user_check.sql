-- Los eventos de estadísticas anónimos no pueden hacerse pasar por otro usuario.
drop policy if exists events_insert on public.events;
create policy events_insert on public.events
  for insert to public
  with check (listing_is_published(listing_id) and (user_id is null or user_id = auth.uid()));
