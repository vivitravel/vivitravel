// Esqueletos de carga: ocupan el mismo lugar que la página real, así al navegar no hay saltos ni un "Cargando…" suelto.

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-border-soft bg-white">
      <div className="aspect-[4/3] animate-pulse bg-surface" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-surface" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-surface" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
        <div className="h-10 animate-pulse rounded-lg bg-surface" />
      </div>
    </div>
  );
}

export function DestinationSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando destino" className="min-h-screen">
      <div className="min-h-[18rem] bg-navy" />
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export function ListingPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando propuesta" className="mx-auto min-h-screen max-w-6xl px-4 py-8">
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="aspect-[4/3] animate-pulse rounded-card bg-surface" />
        <div className="space-y-4">
          <div className="h-4 w-1/3 animate-pulse rounded bg-surface" />
          <div className="h-8 w-4/5 animate-pulse rounded bg-surface" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
          <div className="h-24 animate-pulse rounded-card bg-surface" />
          <div className="h-12 animate-pulse rounded-lg bg-surface" />
        </div>
      </div>
    </div>
  );
}
