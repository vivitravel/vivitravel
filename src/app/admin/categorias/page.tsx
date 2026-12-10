export const instant = false;
import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { CategoriesManager, type AdminCategory } from "./CategoriesManager";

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

export default async function CategoriasPage() {
  await connection();
  return <CategoriesManager categories={await getCategories()} />;
}
