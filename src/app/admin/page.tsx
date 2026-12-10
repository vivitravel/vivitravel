export const instant = false;
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { createClient } from "@/lib/supabase/server";
import { MetricsView, type Metrics } from "./MetricsView";

export const metadata: Metadata = { title: "Admin — Vivitravels" };

async function getCounts() {
  const supabase = await requireAdminClient();

  const [
    { count: totalListings },
    { count: inReview },
    { count: published },
    { count: paused },
    { count: totalProviders },
    { count: pendingProviders },
    { count: totalUsers },
  ] = await Promise.all([
    supabase.from("listings").select("*", { count: "exact", head: true }),
    supabase.from("listings").select("*", { count: "exact", head: true }).eq("status", "in_review"),
    supabase.from("listings").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("listings").select("*", { count: "exact", head: true }).eq("status", "paused"),
    supabase.from("providers").select("*", { count: "exact", head: true }),
    supabase.from("providers").select("*", { count: "exact", head: true }).eq("approved", false),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
  ]);

  return { totalListings, inReview, published, paused, totalProviders, pendingProviders, totalUsers };
}

type SP = Promise<{ dias?: string }>;

export default function AdminDashboard({ searchParams }: { searchParams: SP }) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-surface" />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

// Con la sesión del usuario: la función de la base verifica que sea administrador.
async function ActivityMetrics({ days }: { days: number }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_metrics", { p_days: days });
  if (error) {
    console.error("admin_metrics:", error.message);
    return <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">No pudimos cargar las métricas. Recargá la página.</p>;
  }
  return <MetricsView metrics={data as Metrics} days={days} />;
}

async function Dashboard({ searchParams }: { searchParams: SP }) {
  await connection();
  const m = await getCounts();
  const requested = Number((await searchParams).dias);
  const days = [7, 30, 90].includes(requested) ? requested : 30;

  const cards = [
    { label: "En revisión", value: m.inReview ?? 0, href: "/admin/publicaciones?status=in_review", urgent: (m.inReview ?? 0) > 0 },
    { label: "Publicadas", value: m.published ?? 0, href: "/admin/publicaciones?status=published" },
    { label: "Pausadas", value: m.paused ?? 0, href: "/admin/publicaciones?status=paused" },
    { label: "Total publicaciones", value: m.totalListings ?? 0, href: "/admin/publicaciones" },
    { label: "Prestadores pendientes", value: m.pendingProviders ?? 0, href: "/admin/prestadores?aprobados=false", urgent: (m.pendingProviders ?? 0) > 0 },
    { label: "Total prestadores", value: m.totalProviders ?? 0, href: "/admin/prestadores" },
    { label: "Usuarios registrados", value: m.totalUsers ?? 0, href: "/admin/usuarios" },
  ];

  return (
    <div className="space-y-8">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label}>
            <Link
              href={c.href}
              className={`block rounded-card border p-5 transition hover:shadow-sm ${
                c.urgent ? "border-orange bg-orange/5" : "border-border-soft bg-white"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{c.label}</p>
              <p className={`mt-1 text-3xl font-bold ${c.urgent ? "text-orange" : "text-navy"}`}>
                {c.value}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <ActivityMetrics days={days} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/admin/publicaciones/nueva" className="btn btn-primary text-center">
          + Nueva publicación editorial
        </Link>
        <Link href="/admin/destinos" className="btn btn-secondary text-center">
          Gestionar destinos
        </Link>
        <Link href="/admin/categorias" className="btn btn-secondary text-center">
          Gestionar categorías
        </Link>
      </div>
    </div>
  );
}
