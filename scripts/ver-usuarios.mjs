// Lista las cuentas registradas con su rol (solo lectura), consultando directo la base.
// Uso: node scripts/ver-usuarios.mjs
import fs from "node:fs";
import pg from "pg";

const raw = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const env = Object.fromEntries(
  raw.split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const ref = env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
const host = env.SUPABASE_DB_HOST || "aws-0-us-east-1.pooler.supabase.com";
const client = new pg.Client({ host, port: 5432, user: `postgres.${ref}`, password: env.SUPABASE_DB_PASSWORD, database: "postgres", ssl: { rejectUnauthorized: false } });
await client.connect();

const { rows } = await client.query(`
  select u.email, p.role, u.email_confirmed_at is not null as confirmado, u.created_at::date as alta,
         (u.confirmation_token is null or u.recovery_token is null or u.email_change_token_new is null or u.email_change is null) as campos_vacios
  from auth.users u left join public.profiles p on p.id = u.id
  order by u.created_at`);
console.log(`Cuentas registradas: ${rows.length}\n`);
for (const r of rows) {
  const rol = { admin: "ADMIN", provider: "prestador", traveler: "viajero" }[r.role] ?? "sin perfil";
  console.log(`${rol.padEnd(10)} ${r.email}  alta ${r.alta.toISOString().slice(0, 10)}  ${r.confirmado ? "(mail confirmado)" : "(SIN confirmar)"}${r.campos_vacios ? "  [campos vacíos]" : ""}`);
}
await client.end();
