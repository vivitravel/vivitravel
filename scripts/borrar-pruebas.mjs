// Borra los prestadores de prueba (mails @test.vivi), sus publicaciones y sus cuentas.
// Uso: node scripts/borrar-pruebas.mjs            → solo muestra qué borraría
//      node scripts/borrar-pruebas.mjs --confirmar → borra (no se puede deshacer)
import { connect } from "./_db.mjs";

const confirm = process.argv.includes("--confirmar");
const db = await connect();
const { rows: users } = await db.query(`select id, email from auth.users where email ilike '%@test.vivi'`);
const ids = users.map((u) => u.id);
const { rows: listings } = await db.query(
  `select l.id, l.title from listings l join providers p on p.id = l.provider_id where p.owner_id = any($1)`,
  [ids],
);

console.log(`Cuentas de prueba: ${users.map((u) => u.email).join(", ") || "ninguna"}`);
console.log(`Publicaciones de prueba: ${listings.map((l) => l.title).join(", ") || "ninguna"}`);
if (!confirm) {
  console.log("\nNo se borró nada. Para borrar, corré lo mismo con --confirmar al final.");
} else if (ids.length) {
  await db.query("begin");
  await db.query(`delete from listings where id = any($1)`, [listings.map((l) => l.id)]);
  await db.query(`delete from auth.users where id = any($1)`, [ids]);
  await db.query("commit");
  console.log("\nBorrado.");
}
await db.end();
