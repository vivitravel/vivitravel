// Conexión directa a la base (usa SUPABASE_DB_PASSWORD de .env.local).
import fs from "node:fs";
import pg from "pg";

export async function connect() {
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
  return client;
}
