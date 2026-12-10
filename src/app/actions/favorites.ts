"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function toggleFavorite(listingId: string): Promise<{ favorited: boolean } | { error: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "login_required" };

  const { data: existing } = await supabase
    .from("favorites")
    .select("listing_id")
    .eq("user_id", user.id)
    .eq("listing_id", listingId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("listing_id", listingId);
    if (error) return { error: "No pudimos quitarlo de favoritos." };
    revalidatePath("/viajero/favoritos");
    return { favorited: false };
  } else {
    const { error } = await supabase.from("favorites").insert({ user_id: user.id, listing_id: listingId });
    if (error) return { error: "No pudimos guardarlo en favoritos." };
    revalidatePath("/viajero/favoritos");
    return { favorited: true };
  }
}
