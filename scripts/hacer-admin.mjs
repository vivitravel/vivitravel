// Le da rol de administrador a una cuenta ya registrada en la web.
// Uso: node scripts/hacer-admin.mjs vivitravelsmail@gmail.com
import { connect } from "./_db.mjs";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.log("Falta el mail. Ej.: node scripts/hacer-admin.mjs vivitravelsmail@gmail.com");
  process.exit(1);
}
const db = await connect();
const { rows } = await db.query(
  `update public.profiles p set role = 'admin'
   from auth.users u where u.id = p.id and lower(u.email) = $1
   returning u.email, u.email_confirmed_at is not null as confirmado`,
  [email],
);
if (!rows.length) {
  console.log(`No hay ninguna cuenta registrada con ${email}. Primero tiene que registrarse en la web.`);
} else {
  console.log(`Listo: ${rows[0].email} ahora es ADMIN.${rows[0].confirmado ? "" : " Ojo: todavía no confirmó el mail (tiene que tocar el link que le llegó)."}`);
}
await db.end();
