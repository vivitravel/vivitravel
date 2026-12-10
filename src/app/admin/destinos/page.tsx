export const instant = false;
import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { siteAssetUrl } from "@/lib/format";
import { DestinationsManager, type AdminDestination } from "./DestinationsManager";

export const metadata: Metadata = { title: "Destinos — Admin" };

async function getDestinations(): Promise<AdminDestination[]> {
  const supabase = await requireAdminClient();
  const { data } = await supabase
    .from("destinations")
    .select("id, name, slug, province, featured, sort_order, photo_url")
    .order("sort_order");
  return (data ?? []).map((d) => ({
    id: d.id,
    name: d.name,
    slug: d.slug,
    province: d.province,
    featured: d.featured,
    sort_order: d.sort_order,
    photo: siteAssetUrl(d.photo_url),
  }));
}

export default async function DestinosPage() {
  await connection();
  return <DestinationsManager destinations={await getDestinations()} />;
}
