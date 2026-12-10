export const instant = false;
import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { CategoriesManager, type AdminCategory } from "./CategoriesManager";
import { TagsManager, type AdminTag } from "./TagsManager";

export const metadata: Metadata = { title: "Categorías — Admin" };

async function getCategories(): Promise<AdminCategory[]> {
  const supabase = await requireAdminClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name, sort_order, attributes(label, sort_order)")
    .order("sort_order");
  return (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    sort_order: c.sort_order,
    filters: [...(c.attributes ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((a) => a.label),
  }));
}

async function getTags(): Promise<AdminTag[]> {
  const supabase = await requireAdminClient();
  const { data } = await supabase.from("tags").select("id, name, listing_tags(count)").order("sort_order");
  return (data ?? []).map((t) => ({ id: t.id, name: t.name, count: t.listing_tags?.[0]?.count ?? 0 }));
}

export default async function CategoriasPage() {
  await connection();
  const [categories, tags] = await Promise.all([getCategories(), getTags()]);
  return (
    <div className="space-y-12">
      <CategoriesManager categories={categories} />
      <TagsManager tags={tags} />
    </div>
  );
}
