const TZ = "America/Argentina/Buenos_Aires";

export type SubscriptionRow = {
  id: string;
  status: string;
  starts_at: string | null;
  expires_at: string | null;
  created_at: string;
  amount_ars: number | null;
  paid_at: string | null;
  payment_method: string | null;
  payment_reference: string | null;
  notes: string | null;
  plan_id: string;
  plans: { name: string; max_listings: number | null; max_photos_per_listing: number | null } | null;
};

export function fmtDate(value: string | null) {
  if (!value) return "—";
  // Las fechas sin hora (YYYY-MM-DD) se muestran tal cual, sin corrimiento por zona horaria
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split("-").reverse().join("/");
  return new Date(value).toLocaleDateString("es-AR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
}

export function fmtMoney(value: number | null) {
  return value === null || value === undefined ? "—" : `$ ${Number(value).toLocaleString("es-AR")}`;
}

export function expiryInfo(expiresAt: string | null, now: number) {
  if (!expiresAt) return { label: "Sin vencimiento", tone: "ok" as const };
  const days = Math.ceil((new Date(expiresAt).getTime() - now) / 86_400_000);
  if (days <= 0) return { label: "Vencido", tone: "bad" as const };
  if (days <= 7) return { label: `Vence en ${days} ${days === 1 ? "día" : "días"}`, tone: "warn" as const };
  return { label: `Vence en ${days} días`, tone: "ok" as const };
}

export const TONE_CLASS = {
  ok: "bg-green-100 text-green-800",
  warn: "bg-amber-100 text-amber-800",
  bad: "bg-red-100 text-red-800",
};
