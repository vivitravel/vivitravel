-- Correcciones de seguridad (parte 2). Aplicar DESPUÉS de publicar el código que usa get_shared_trip().
-- Con estas políticas cualquiera podía listar todas las rutas compartidas sin tener el link.

drop policy if exists trips_public_read on trips;
drop policy if exists trip_items_public_read on trip_items;
