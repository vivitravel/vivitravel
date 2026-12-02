// Carga los lugares gratuitos de la planilla del cliente como publicaciones editoriales (sin prestador).
// Uso: node scripts/import-gratuitos.mjs "<carpeta con las fotos>"  [--dry]
// Lee scripts/data/gratuitos.json. Quedan en BORRADOR: el admin las publica desde el panel.
// Se puede correr de nuevo: saltea las que ya existen (por slug).
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = process.argv[2];
const dry = process.argv.includes("--dry");
if (!root || !fs.existsSync(root)) {
  console.error('Falta la carpeta de fotos. Ej.: node scripts/import-gratuitos.mjs "$HOME/Downloads/Publicaciones Gratuitas"');
  process.exit(1);
}

const envRaw = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const env = Object.fromEntries(
  envRaw.split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

let sharp = null;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.log("(sharp no está disponible: las fotos se suben sin achicar)");
}

const places = JSON.parse(fs.readFileSync(new URL("./data/gratuitos.json", import.meta.url), "utf8"));
const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const slugify = (s) => fold(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const OK_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);

// Todas las fotos de la carpeta (recursivo)
const allFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (OK_EXT.has(path.extname(e.name).toLowerCase())) allFiles.push(p);
  }
})(root);

function photosFor(place) {
  if (place.photos) return place.photos.map((rel) => path.join(root, rel)).filter((p) => fs.existsSync(p));
  const re = new RegExp(`${place.id}\\b`);
  return allFiles.filter((p) => re.test(path.basename(p))).sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
}

const { data: cat } = await db.from("categories").select("id").eq("slug", "actividades-y-experiencias").single();
const { data: dests } = await db.from("destinations").select("id, name, province");
function destinationFor(place) {
  const loc = fold(place.locality);
  const prov = fold(place.province);
  const hit = (dests ?? []).find((d) => {
    const n = fold(d.name);
    return loc.includes(n) || (n === fold(d.province) && n === prov) || (prov === "caba" && n === "buenos aires");
  });
  return hit?.id ?? null;
}

async function uploadPhotos(listingId, slug, files, title) {
  let order = 0;
  for (const file of files.slice(0, 5)) {
    let body = fs.readFileSync(file);
    let ext = path.extname(file).toLowerCase().replace(".jpeg", ".jpg");
    let contentType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    if (sharp) {
      body = await sharp(body).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
      ext = ".jpg";
      contentType = "image/jpeg";
    }
    const storagePath = `editorial/${slug}/${order + 1}${ext}`;
    const { error: upErr } = await db.storage.from("listing-media").upload(storagePath, body, { contentType, upsert: true });
    if (upErr) {
      console.log(`   ! foto ${path.basename(file)}: ${upErr.message}`);
      continue;
    }
    const { error } = await db.from("listing_media").insert({
      listing_id: listingId,
      storage_path: storagePath,
      sort_order: order,
      is_cover: order === 0,
      alt_text: title,
    });
    if (error) console.log(`   ! foto ${path.basename(file)}: ${error.message}`);
    order++;
  }
  return order;
}

let created = 0, skipped = 0, photosTotal = 0;
for (const place of places) {
  const files = photosFor(place);

  // Ya existe en la web: solo se le suman fotos si no tiene.
  if (place.existing_slug) {
    const { data: ex } = await db.from("listings").select("id, listing_media(id)").eq("slug", place.existing_slug).maybeSingle();
    if (ex && !ex.listing_media?.length && files.length) {
      console.log(`+ fotos a "${place.title}" (ya existía): ${files.length}`);
      if (!dry) photosTotal += await uploadPhotos(ex.id, place.existing_slug, files, place.title);
    } else {
      console.log(`= ${place.title}: ya está en la web`);
    }
    skipped++;
    continue;
  }

  const slug = slugify(`${place.title} ${place.locality}`);
  const { data: dup } = await db.from("listings").select("id").eq("slug", slug).maybeSingle();
  if (dup) {
    console.log(`= ${place.title}: ya cargado`);
    skipped++;
    continue;
  }

  console.log(`+ ${place.id} ${place.title} (${place.locality}, ${place.province}) — ${files.length} fotos`);
  if (dry) continue;

  const { data: row, error } = await db
    .from("listings")
    .insert({
      is_editorial: true,
      provider_id: null,
      category_id: cat.id,
      destination_id: destinationFor(place),
      title: place.title,
      slug,
      province: place.province,
      locality: place.locality,
      description: place.description || null,
      address: place.address,
      lat: place.lat,
      lng: place.lng,
      official_url: place.official_url,
      hours: place.hours,
      price_from: null,
      price_unit: null,
      status: "draft",
    })
    .select("id")
    .single();
  if (error) {
    console.log(`   ! no se pudo crear: ${error.message}`);
    continue;
  }
  created++;
  photosTotal += await uploadPhotos(row.id, slug, files, place.title);
}

console.log(`\nListo: ${created} lugares nuevos (en borrador), ${skipped} ya existían, ${photosTotal} fotos subidas.`);
