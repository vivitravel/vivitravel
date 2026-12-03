// Verifica los lugares gratuitos cargados desde la planilla (solo lectura).
// Uso: node scripts/verificar-gratuitos.mjs
import fs from "node:fs";
import pg from "pg";

const raw = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const env = Object.fromEntries(
  raw.split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const ref = env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
const client = new pg.Client({
  host: env.SUPABASE_DB_HOST || "aws-0-us-east-1.pooler.supabase.com", port: 5432, user: `postgres.${ref}`,
  password: env.SUPABASE_DB_PASSWORD, database: "postgres", ssl: { rejectUnauthorized: false },
});
await client.connect();

const { rows: [t] } = await client.query(`
  select count(*)::int as lugares,
         count(*) filter (where status = 'draft')::int as borrador,
         count(*) filter (where status = 'published')::int as publicados,
         count(*) filter (where lat is null or lng is null)::int as sin_mapa,
         count(*) filter (where destination_id is not null)::int as con_destino
  from listings where is_editorial`);
const { rows: [m] } = await client.query(`
  select count(*)::int as fotos, count(distinct listing_id)::int as lugares_con_fotos
  from listing_media lm join listings l on l.id = lm.listing_id where l.is_editorial`);
const { rows: prov } = await client.query(`
  select province, count(*)::int as n from listings where is_editorial group by 1 order by 2 desc`);

console.log(`Lugares gratuitos: ${t.lugares}  (borrador ${t.borrador}, publicados ${t.publicados})`);
console.log(`Con fotos: ${m.lugares_con_fotos}  · fotos en total: ${m.fotos}`);
console.log(`Sin coordenadas: ${t.sin_mapa}  · asociados a un destino: ${t.con_destino}`);
console.log(`Por provincia: ${prov.map((p) => `${p.province} ${p.n}`).join(", ")}`);

// Prueba que las fotos se puedan abrir desde internet (muestra de 10).
const { rows: sample } = await client.query(`
  select storage_path from listing_media lm join listings l on l.id = lm.listing_id
  where l.is_editorial order by random() limit 10`);
let ok = 0;
for (const s of sample) {
  const r = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-media/${s.storage_path}`, { method: "HEAD" });
  if (r.ok) ok++; else console.log(`  ! foto que no abre: ${s.storage_path} (${r.status})`);
}
console.log(`Fotos de muestra que abren bien: ${ok} de ${sample.length}`);
await client.end();
