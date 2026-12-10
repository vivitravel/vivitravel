export const instant = false;
import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { PlanEditForm, type EditablePlan } from "./PlanEditForm";

export const metadata: Metadata = { title: "Planes — Admin" };

async function getPlans() {
  const supabase = await requireAdminClient();
  const { data } = await supabase.from("plans").select("*").order("sort_order");
  return (data ?? []) as EditablePlan[];
}

export default async function PlanesAdminPage() {
  await connection();
  const plans = await getPlans();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-navy">Planes</h2>
        <p className="text-sm text-muted">
          Los cambios se ven en la página pública de planes. Para activar un plan a un prestador, entrá a Prestadores.
        </p>
      </div>
      {plans.map((p) => (
        <PlanEditForm key={p.id} plan={p} />
      ))}
    </div>
  );
}
