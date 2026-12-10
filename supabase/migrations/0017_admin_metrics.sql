-- Métricas del panel de administración: un solo llamado con todo, comparado con el período anterior.

create or replace function admin_metrics(p_days int default 30) returns jsonb
language plpgsql security definer stable set search_path = public as $$
declare
  days int := least(greatest(coalesce(p_days, 30), 1), 365);
  since timestamptz;
  before timestamptz;
begin
  if not is_admin() then
    raise exception 'Solo el administrador puede ver las métricas';
  end if;
  since := now() - make_interval(days => days);
  before := since - make_interval(days => days);

  return jsonb_build_object(
    'current', (
      select jsonb_build_object(
        'views', count(*) filter (where type = 'view'),
        'visitors', count(distinct session_id) filter (where type = 'view'),
        'contacts', count(*) filter (where type::text like 'click_%'),
        'saves', count(distinct (coalesce(session_id, id::text), listing_id, type)) filter (where type in ('favorite', 'add_to_trip')),
        'new_users', (select count(*) from profiles where created_at >= since)
      ) from events where created_at >= since
    ),
    'previous', (
      select jsonb_build_object(
        'views', count(*) filter (where type = 'view'),
        'visitors', count(distinct session_id) filter (where type = 'view'),
        'contacts', count(*) filter (where type::text like 'click_%'),
        'saves', count(distinct (coalesce(session_id, id::text), listing_id, type)) filter (where type in ('favorite', 'add_to_trip')),
        'new_users', (select count(*) from profiles where created_at >= before and created_at < since)
      ) from events where created_at >= before and created_at < since
    ),
    'top_listings', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.views desc, t.contacts desc, t.title), '[]'::jsonb) from (
        select l.id, l.title,
               count(*) filter (where e.type = 'view') as views,
               count(*) filter (where e.type::text like 'click_%') as contacts
        from events e join listings l on l.id = e.listing_id
        where e.created_at >= since and (e.type = 'view' or e.type::text like 'click_%')
        group by l.id, l.title
        order by views desc, contacts desc, l.title
        limit 10
      ) t
    ),
    'destinations', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.total desc, t.name), '[]'::jsonb) from (
        select d.name, count(*) as total
        from events e join listings l on l.id = e.listing_id join destinations d on d.id = l.destination_id
        where e.created_at >= since and e.type = 'view'
        group by d.name order by total desc, d.name limit 8
      ) t
    ),
    'categories', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.total desc, t.name), '[]'::jsonb) from (
        select c.name, count(*) as total
        from events e join listings l on l.id = e.listing_id join categories c on c.id = l.category_id
        where e.created_at >= since and e.type = 'view'
        group by c.name order by total desc, c.name
      ) t
    ),
    'channels', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.total desc, t.name), '[]'::jsonb) from (
        select case type::text
                 when 'click_whatsapp' then 'WhatsApp'
                 when 'click_instagram' then 'Instagram'
                 when 'click_facebook' then 'Facebook'
                 when 'click_web' then 'Sitio web'
                 when 'click_mail' then 'Mail'
                 when 'click_phone' then 'Llamada'
                 else 'Otros'
               end as name,
               count(*) as total
        from events where created_at >= since and type::text like 'click_%'
        group by 1
      ) t
    ),
    'origins', (
      select coalesce(jsonb_agg(jsonb_build_object('name', o.source, 'total', o.total) order by o.total desc), '[]'::jsonb)
      from listing_origins(since, now() + interval '1 second') o
    )
  );
end $$;

revoke execute on function admin_metrics(int) from public, anon;
grant execute on function admin_metrics(int) to authenticated;
