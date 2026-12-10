"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/app/actions/subscriptions";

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
