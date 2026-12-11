// Crea una cuenta de prueba de cada rol (viajero, prestador y admin) para que el cliente pruebe.
// Las contraseñas se generan al azar y quedan solo en usuarios-de-prueba.txt (ignorado por git).
// Uso: node scripts/crear-usuarios-prueba.mjs            → crea (o renueva las contraseñas)
//      node scripts/crear-usuarios-prueba.mjs --ensayo   → prueba todo y no guarda nada
//      node scripts/crear-usuarios-prueba.mjs --borrar   → elimina las tres cuentas
import { randomInt, randomUUID } from "node:crypto";
import fs from "node:fs";
import { connect } from "./_db.mjs";

const SITE = "https://vivitravel.vercel.app";
const FILE = new URL("../usuarios-de-prueba.txt", import.meta.url);
const ACCOUNTS = [
  { role: "traveler", label: "Viajero", email: "prueba.viajero@vivitravels.com.ar", name: "Viajero de prueba" },
  { role: "provider", label: "Prestador", email: "prueba.prestador@vivitravels.com.ar", name: "Prestador de prueba" },
  { role: "admin", label: "Administrador", email: "prueba.admin@vivitravels.com.ar", name: "Admin de prueba" },
];

// Sin caracteres que se confundan al copiar (0/O, 1/l/I).
function password() {
  const abc = "abcdefghjkmnpqrstuvwxyz";
  const all = abc + abc.toUpperCase() + "23456789";
  return Array.from({ length: 14 }, () => all[randomInt(all.length)]).join("");
}

const dryRun = process.argv.includes("--ensayo");
const remove = process.argv.includes("--borrar");
const db = await connect();

try {
  await db.query("begin");
  const emails = ACCOUNTS.map((a) => a.email);

  if (remove) {
    await db.query(
      `delete from listings where provider_id in
         (select p.id from providers p join auth.users u on u.id = p.owner_id where u.email = any($1))`,
      [emails],
    );
    const { rowCount } = await db.query(`delete from auth.users where email = any($1)`, [emails]);
    await db.query("commit");
    fs.rmSync(FILE, { force: true });
    console.log(`Cuentas de prueba eliminadas: ${rowCount}.`);
  } else {
    const lines = [];
    const logins = [];
    for (const a of ACCOUNTS) {
      const pass = password();
      const found = await db.query(`select id from auth.users where email = $1`, [a.email]);
      const id = found.rows[0]?.id ?? randomUUID();

      if (found.rowCount) {
        await db.query(`update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf')), updated_at = now() where id = $1`, [id, pass]);
      } else {
        // Los campos de token van como texto vacío: si quedan NULL, el listado de usuarios falla.
        await db.query(
          `insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
             raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
             confirmation_token, recovery_token, email_change, email_change_token_new)
           values ('00000000-0000-0000-0000-000000000000', $1, 'authenticated', 'authenticated', $2,
             extensions.crypt($3, extensions.gen_salt('bf')), now(),
             '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', $4::text), now(), now(),
             '', '', '', '')`,
          [id, a.email, pass, a.name],
        );
        await db.query(
          `insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
           values ($1::text, $1::uuid, jsonb_build_object('sub', $1::text, 'email', $2::text, 'email_verified', true), 'email', now(), now())`,
          [id, a.email],
        );
      }
      await db.query(`update profiles set role = $2, full_name = $3 where id = $1`, [id, a.role, a.name]);

      if (a.role === "provider") await ensureBusiness(id, a.email);
      logins.push({ label: a.label, email: a.email, password: pass });
      lines.push(`${a.label}\n  Usuario:    ${a.email}\n  Contraseña: ${pass}`);
    }

    // Comprobación: las tres quedaron con su rol y la contraseña guardada.
    const check = await db.query(
      `select count(*)::int as n from auth.users u join profiles p on p.id = u.id
       join auth.identities i on i.user_id = u.id where u.email = any($1) and u.encrypted_password <> ''`,
      [emails],
    );
    if (check.rows[0].n !== ACCOUNTS.length) throw new Error("Alguna cuenta quedó incompleta.");

    if (dryRun) {
      await db.query("rollback");
      console.log("Ensayo correcto: no se guardó nada.");
    } else {
      await db.query("commit");
      fs.writeFileSync(FILE, `Cuentas de prueba de ViviTravels\nEntrar en: ${SITE}/login\n\n${lines.join("\n\n")}\n`, "utf8");
      console.log("Listo. Los usuarios y contraseñas quedaron en usuarios-de-prueba.txt");
      await checkLogins(logins);
    }
  }
} catch (e) {
  await db.query("rollback");
  console.error("No se creó nada:", e.message);
  process.exitCode = 1;
} finally {
  await db.end();
}

/** Intenta entrar con cada cuenta, como lo haría la web. */
async function checkLogins(logins) {
  const env = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const value = (name) => env.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim();
  const url = value("NEXT_PUBLIC_SUPABASE_URL");
  const apikey = value("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  for (const { label, email, password } of logins) {
    const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    console.log(res.ok ? `  ${label}: entra bien` : `  ${label}: NO pudo entrar (error ${res.status})`);
  }
}

/** Negocio de prueba sin aprobar (para probar la aprobación) con un plan pago vigente. */
async function ensureBusiness(userId, email) {
  let { rows } = await db.query(`select id from providers where owner_id = $1`, [userId]);
  if (!rows.length) {
    ({ rows } = await db.query(
      `insert into providers (owner_id, business_name, description, email, province, locality)
       values ($1, 'Negocio de prueba', 'Cuenta para probar el panel del prestador.', $2, 'Río Negro', 'Bariloche')
       returning id`,
      [userId, email],
    ));
  }
  const providerId = rows[0].id;
  const plan = await db.query(`select id from plans where not is_free and active order by sort_order offset 1 limit 1`);
  await db.query(`update subscriptions set status = 'expired' where provider_id = $1 and status = 'active'`, [providerId]);
  await db.query(
    `insert into subscriptions (provider_id, plan_id, status, starts_at, expires_at, notes)
     values ($1, $2, 'active', now(), now() + interval '3 months', 'Cuenta de prueba')`,
    [providerId, plan.rows[0].id],
  );
}
