"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/app/actions/subscriptions";
import { remapValue } from "@/lib/attribute-rows";

// Destinos y categorías. Se escribe con la sesión del usuario: RLS solo deja al admin.
async function adminSession() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return perfil?.role === "admin" ? supabase : null;
}

const NOT_ADMIN: FormState = { ok: false, message: "Tu sesión no tiene permisos de administrador. Volvé a ingresar." };

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function slugify(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function refresh(tag: "destinations" | "categories") {
  updateTag(tag);
  revalidatePath(tag === "destinations" ? "/admin/destinos" : "/admin/categorias");
  revalidatePath("/", "layout");
}

export async function saveDestination(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;

  const id = str(formData, "id");
  const name = str(formData, "name");
  const province = str(formData, "province");
  if (!name || !province) return { ok: false, message: "Completá el nombre y la provincia." };

  const fields = {
    name,
    province,
    featured: formData.get("featured") === "on",
    sort_order: Number(str(formData, "sort_order")) || 0,
  };
  // El slug (la dirección web) se define al crear y no cambia, para no romper links.
  const { error } = id
    ? await supabase.from("destinations").update(fields).eq("id", id)
    : await supabase.from("destinations").insert({ ...fields, slug: slugify(name) });
  if (error) {
    console.error("saveDestination:", error.message);
    return { ok: false, message: error.code === "23505" ? "Ya existe un destino con ese nombre." : "No pudimos guardar el destino." };
  }
  refresh("destinations");
  return { ok: true, message: id ? "Cambios guardados." : "Destino agregado." };
}

/** La foto ya se subió a Storage desde el navegador; acá se asocia al destino. */
export async function setDestinationPhoto(id: string, path: string): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;
  if (!/^destinos\/[a-z0-9._-]+$/i.test(path)) return { ok: false, message: "Archivo no válido." };

  const { error } = await supabase.from("destinations").update({ photo_url: path }).eq("id", id);
  if (error) {
    console.error("setDestinationPhoto:", error.message);
    return { ok: false, message: "No pudimos guardar la foto." };
  }
  refresh("destinations");
  return { ok: true, message: "Foto actualizada." };
}

export async function removeDestination(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;
  const id = str(formData, "id");

  const { count } = await supabase.from("listings").select("id", { count: "exact", head: true }).eq("destination_id", id);
  if (count) {
    return { ok: false, message: `No se puede eliminar: tiene ${count} publicaciones. Cambiales el destino primero.` };
  }
  const { error } = await supabase.from("destinations").delete().eq("id", id);
  if (error) {
    console.error("removeDestination:", error.message);
    return { ok: false, message: "No pudimos eliminar el destino." };
  }
  refresh("destinations");
  return { ok: true, message: "Destino eliminado." };
}

export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;

  const id = str(formData, "id");
  const name = str(formData, "name");
  if (!name) return { ok: false, message: "Completá el nombre." };

  const fields = { name, sort_order: Number(str(formData, "sort_order")) || 0 };
  const { error } = id
    ? await supabase.from("categories").update(fields).eq("id", id)
    : await supabase.from("categories").insert({ ...fields, slug: slugify(name) });
  if (error) {
    console.error("saveCategory:", error.message);
    return { ok: false, message: error.code === "23505" ? "Ya existe una categoría con ese nombre." : "No pudimos guardar la categoría." };
  }
  refresh("categories");
  return { ok: true, message: id ? "Cambios guardados." : "Categoría agregada." };
}

export async function removeCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;
  const id = str(formData, "id");

  const { count } = await supabase.from("listings").select("id", { count: "exact", head: true }).eq("category_id", id);
  if (count) {
    return { ok: false, message: `No se puede eliminar: tiene ${count} publicaciones.` };
  }
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    console.error("removeCategory:", error.message);
    return { ok: false, message: "No pudimos eliminar la categoría." };
  }
  refresh("categories");
  return { ok: true, message: "Categoría eliminada." };
}

// ── Datos de cada categoría (tabla attributes) ────────────────

export type AttributeInput = {
  /** Vacío si es un dato nuevo. */
  id?: string;
  categoryId: string;
  label: string;
  type: string;
  filterable: boolean;
  /** `original` es el nombre guardado de la opción; null si es nueva. */
  options: { original: string | null; name: string }[];
  /** Lo que el admin ya confirmó (el `confirm` que devolvió el intento anterior). */
  confirmed?: string;
};

/** Si viene `confirm`, no se guardó nada: hay que mostrar el mensaje y volver a llamar confirmando. */
export type AttributeResult = { ok: boolean; message: string; confirm?: string };

const fail = (message: string): AttributeResult => ({ ok: false, message });
const publicaciones = (n: number) => (n === 1 ? "1 publicación" : `${n} publicaciones`);
const sameName = (a: string, b: string) => a.localeCompare(b, "es", { sensitivity: "accent" }) === 0;

type Supabase = NonNullable<Awaited<ReturnType<typeof adminSession>>>;

/** Todos los valores cargados de un dato (de a 1000, que es el tope de cada consulta). */
async function attributeValues(supabase: Supabase, attributeId: string) {
  const rows: { listing_id: string; value: unknown }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("listing_attribute_values")
      .select("listing_id, value")
      .eq("attribute_id", attributeId)
      .order("listing_id")
      .range(from, from + 999);
    if (error) {
      console.error("attributeValues:", error.message);
      return null;
    }
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export async function saveAttribute(input: AttributeInput): Promise<AttributeResult> {
  const supabase = await adminSession();
  if (!supabase) return { ok: false, message: NOT_ADMIN!.message };
  const failed = fail("No pudimos guardar el dato. Probá de nuevo.");

  const label = String(input.label ?? "").trim();
  if (!label) return fail("Escribí el nombre del dato.");

  const { data: siblings, error: readError } = await supabase
    .from("attributes")
    .select("id, key, label, type, options, sort_order")
    .eq("category_id", input.categoryId);
  if (readError) {
    console.error("saveAttribute:", readError.message);
    return failed;
  }
  const current = input.id ? siblings.find((a) => a.id === input.id) : undefined;
  if (input.id && !current) return fail("Ese dato ya no existe. Actualizá la página.");
  if (siblings.some((a) => a.id !== input.id && sameName(a.label, label))) {
    return fail("Ya hay un dato con ese nombre en esta categoría.");
  }

  const type = String(input.type);
  if (!["select", "multiselect", "number"].includes(type) && type !== current?.type) {
    return fail("Elegí qué se completa en este dato.");
  }
  const hasOptions = type === "select" || type === "multiselect";
  const options = (hasOptions ? input.options : [])
    .map((o) => ({ original: o.original, name: String(o.name ?? "").trim() }))
    .filter((o) => o.name || o.original !== null);
  if (options.some((o) => !o.name)) return fail("Hay una opción sin nombre. Escribilo o tocá “Quitar”.");
  if (hasOptions && !options.length) return fail("Agregá al menos una opción.");
  const repeated = options.find((o, i) => options.findIndex((x) => sameName(x.name, o.name)) !== i);
  if (repeated) return fail(`La opción “${repeated.name}” está repetida.`);

  const fields = { label, type, filterable: Boolean(input.filterable), options: hasOptions ? options.map((o) => o.name) : null };

  if (!current) {
    // La clave (se usa en la dirección del buscador) se arma con el nombre y después no cambia.
    const base = slugify(label).replace(/-/g, "_").slice(0, 40) || "dato";
    let key = base;
    for (let n = 2; siblings.some((a) => a.key === key); n++) key = `${base}_${n}`;
    const sort_order = Math.max(0, ...siblings.map((a) => a.sort_order)) + 1;
    const { error } = await supabase.from("attributes").insert({ ...fields, key, sort_order, category_id: input.categoryId });
    if (error) {
      console.error("saveAttribute insert:", error.message);
      return failed;
    }
    refresh("categories");
    return { ok: true, message: `Agregamos “${label}”.` };
  }

  const values = await attributeValues(supabase, current.id);
  if (!values) return failed;
  if (type !== current.type && values.length) {
    return fail(`No se puede cambiar el tipo: ${publicaciones(values.length)} ya ${values.length === 1 ? "completó" : "completaron"} este dato.`);
  }

  // Nombre viejo → nombre nuevo, o null si la opción se quitó.
  const changes = new Map<string, string | null>();
  if (hasOptions && type === current.type) {
    const saved: string[] = Array.isArray(current.options) ? current.options : [];
    if (options.some((o) => o.original !== null && !saved.includes(o.original))) {
      return fail("Las opciones cambiaron mientras editabas. Actualizá la página y probá de nuevo.");
    }
    // Quitar una opción y volver a escribirla es lo mismo que no haberla quitado.
    const kept = new Set(options.map((o) => o.original));
    for (const o of options) {
      if (o.original !== null) continue;
      const match = saved.find((s) => !kept.has(s) && sameName(s, o.name));
      if (match) {
        o.original = match;
        kept.add(match);
      }
    }
    const removed = saved.filter((s) => !kept.has(s));
    for (const s of removed) changes.set(s, null);
    for (const o of options) if (o.original !== null && o.original !== o.name) changes.set(o.original, o.name);

    // Reusar en el mismo guardado un nombre que se está cambiando o quitando puede mezclar datos.
    for (const [from, to] of changes) {
      if (to !== null && saved.some((s) => s !== from && changes.has(s) && sameName(s, to))) {
        return fail(`Hacelo en dos pasos: primero cambiá o quitá la opción “${to}” y guardá, y después usá ese nombre.`);
      }
    }

    if (removed.length) {
      const uses = removed.map((s) => {
        const only = new Map([[s, null]]);
        return [s, values.filter((v) => remapValue(v.value, only) !== undefined).length] as const;
      });
      const token = JSON.stringify(uses);
      if (input.confirmed !== token) {
        const detail = uses
          .map(([name, n]) => `“${name}” (${n === 0 ? "no la usa ninguna publicación" : `la ${n === 1 ? "usa" : "usan"} ${publicaciones(n)}`})`)
          .join(", ");
        const effect = uses.some(([, n]) => n > 0) ? " Se va a borrar de esas publicaciones y no se puede deshacer." : "";
        return { ok: false, confirm: token, message: `Vas a quitar ${detail}.${effect}` };
      }
    }
  }

  // Primero las publicaciones y después la lista de opciones: si algo falla, al reintentar se completa.
  if (changes.size) {
    const updated: { listing_id: string; attribute_id: string; value: unknown }[] = [];
    const emptied: string[] = [];
    for (const row of values) {
      const next = remapValue(row.value, changes);
      if (next === null) emptied.push(row.listing_id);
      else if (next !== undefined) updated.push({ listing_id: row.listing_id, attribute_id: current.id, value: next });
    }
    if (updated.length) {
      const { error } = await supabase.from("listing_attribute_values").upsert(updated, { onConflict: "listing_id,attribute_id" });
      if (error) {
        console.error("saveAttribute values:", error.message);
        return failed;
      }
    }
    // De a 100 para no pasarse del largo máximo de la consulta.
    for (let i = 0; i < emptied.length; i += 100) {
      const { error } = await supabase
        .from("listing_attribute_values")
        .delete()
        .eq("attribute_id", current.id)
        .in("listing_id", emptied.slice(i, i + 100));
      if (error) {
        console.error("saveAttribute clean:", error.message);
        return failed;
      }
    }
  }

  const { error } = await supabase.from("attributes").update(fields).eq("id", current.id);
  if (error) {
    console.error("saveAttribute update:", error.message);
    return failed;
  }
  refresh("categories");
  return { ok: true, message: "Cambios guardados." };
}

export async function removeAttribute(id: string, confirmed?: string): Promise<AttributeResult> {
  const supabase = await adminSession();
  if (!supabase) return { ok: false, message: NOT_ADMIN!.message };
  const failed = fail("No pudimos eliminar el dato. Probá de nuevo.");

  const { count, error: countError } = await supabase
    .from("listing_attribute_values")
    .select("listing_id", { count: "exact", head: true })
    .eq("attribute_id", id);
  if (countError || count === null) {
    console.error("removeAttribute count:", countError?.message);
    return failed;
  }
  if (confirmed !== String(count)) {
    const detail = count
      ? `${publicaciones(count)} ${count === 1 ? "lo tiene cargado y va" : "lo tienen cargado y van"} a perder esa información. No se puede deshacer.`
      : "Ninguna publicación lo tiene cargado.";
    return { ok: false, confirm: String(count), message: `¿Eliminar este dato? ${detail}` };
  }
  // Los valores cargados se borran solos (on delete cascade).
  const { error } = await supabase.from("attributes").delete().eq("id", id);
  if (error) {
    console.error("removeAttribute:", error.message);
    return failed;
  }
  refresh("categories");
  return { ok: true, message: "Dato eliminado." };
}

/** Sube (-1) o baja (1) un dato dentro de su categoría. */
export async function moveAttribute(id: string, step: -1 | 1): Promise<AttributeResult> {
  const supabase = await adminSession();
  if (!supabase) return { ok: false, message: NOT_ADMIN!.message };
  const failed = fail("No pudimos cambiar el orden. Probá de nuevo.");

  const { data: own } = await supabase.from("attributes").select("category_id").eq("id", id).maybeSingle();
  if (!own) return failed;
  const { data: list, error: readError } = await supabase
    .from("attributes")
    .select("id, sort_order")
    .eq("category_id", own.category_id)
    .order("sort_order")
    .order("label");
  if (readError) {
    console.error("moveAttribute:", readError.message);
    return failed;
  }
  const from = list.findIndex((a) => a.id === id);
  const to = from + (step === -1 ? -1 : 1);
  if (from < 0 || to < 0 || to >= list.length) return { ok: true, message: "" };
  [list[from], list[to]] = [list[to], list[from]];

  for (const [i, a] of list.entries()) {
    if (a.sort_order === i + 1) continue;
    const { error } = await supabase.from("attributes").update({ sort_order: i + 1 }).eq("id", a.id);
    if (error) {
      console.error("moveAttribute:", error.message);
      return failed;
    }
  }
  refresh("categories");
  return { ok: true, message: "" };
}

/** Foto de portada de la home: ya subida a Storage desde el navegador. */
export async function setHeroImage(path: string): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;
  if (!/^hero\/[a-z0-9._-]+$/i.test(path)) return { ok: false, message: "Archivo no válido." };

  const { error } = await supabase.from("site_settings").update({ value: path }).eq("key", "hero_image");
  if (error) {
    console.error("setHeroImage:", error.message);
    return { ok: false, message: "No pudimos guardar la foto." };
  }
  updateTag("site-settings");
  revalidatePath("/", "layout");
  return { ok: true, message: "Portada actualizada. Ya se ve en la página de inicio." };
}
