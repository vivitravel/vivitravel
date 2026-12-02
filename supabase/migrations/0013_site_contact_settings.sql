-- Datos de contacto, redes y datos fiscales/legales (editables desde Admin > Sitio).
insert into site_settings (key, value, description) values
  ('contact_email', '""', 'Mail de contacto que se muestra en el pie de página y en los textos legales'),
  ('whatsapp_number', '""', 'WhatsApp de VIVITRAVELS (con código de país, ej. 5491112345678): botón flotante y pie'),
  ('instagram_url', '""', 'Link al perfil de Instagram'),
  ('facebook_url', '""', 'Link a la página de Facebook'),
  ('tiktok_url', '""', 'Link al perfil de TikTok'),
  ('youtube_url', '""', 'Link al canal de YouTube'),
  ('legal_name', '""', 'Razón social del titular de la plataforma'),
  ('cuit', '""', 'CUIT del titular'),
  ('legal_address', '""', 'Domicilio legal del titular (textos legales)'),
  ('legal_updated', '""', 'Fecha de última actualización de los textos legales'),
  ('afip_data_fiscal_url', '""', 'Link del QR "Data Fiscal" de ARCA/AFIP')
on conflict (key) do nothing;
