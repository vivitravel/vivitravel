import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { formatPrice, mediaUrl, priceUnitLabel } from "@/lib/format";
import type { ListingCardData } from "@/lib/types";
import { FavoriteButton } from "./FavoriteButton";

export function ListingCard({
  listing,
  layout = "grid",
  isFavorited = false,
}: {
  listing: ListingCardData;
  layout?: "grid" | "row";
  isFavorited?: boolean;
}) {
  const cover = mediaUrl(listing.cover);
  const unit = priceUnitLabel(listing.price_unit);
  const isRow = layout === "row";

  return (
    <article
      className={`w-full overflow-hidden rounded-card border border-border-soft bg-white shadow-sm transition hover:shadow-md ${
        isRow ? "flex flex-col sm:flex-row" : "flex flex-col"
      }`}
    >
      <Link
        href={`/publicacion/${listing.slug}`}
        className={`relative block bg-surface ${isRow ? "h-48 sm:h-auto sm:w-64 sm:shrink-0" : "aspect-[4/3]"}`}
      >
        {cover ? (
          <Image src={cover} alt={listing.title} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">Sin foto</div>
        )}
        {listing.featured && (
          <span className="absolute left-3 top-3 rounded-full bg-orange px-3 py-1 text-xs font-bold text-navy">
            Destacado
          </span>
        )}
        {listing.is_editorial && !listing.featured && (
          <span className="absolute left-3 top-3 rounded-full bg-turquoise px-3 py-1 text-xs font-bold text-white">
            Gratuito
          </span>
        )}
        <div className="absolute right-3 top-3">
          <FavoriteButton listingId={listing.id} initialFavorited={isFavorited} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {listing.category && (
          <p className="text-xs font-semibold uppercase tracking-wider text-turquoise">{listing.category.name}</p>
        )}
        <h3 className="text-lg font-bold leading-snug">
          <Link href={`/publicacion/${listing.slug}`} className="hover:text-turquoise">
            {listing.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1 text-sm text-muted">
          <MapPin size={14} aria-hidden /> {listing.locality}, {listing.province}
        </p>
        {/* En la grilla las tarjetas son angostas: precio arriba y botón a todo el ancho. */}
        <div
          className={`mt-auto flex flex-col gap-3 border-t border-border-soft pt-3 ${
            isRow ? "sm:flex-row sm:items-center sm:justify-between" : ""
          }`}
        >
          <p className="text-sm">
            {listing.is_editorial ? (
              <span className="text-lg font-bold text-turquoise">Gratuito</span>
            ) : (
              <>
                <span className="text-muted">Desde </span>
                <span className="text-lg font-bold">{formatPrice(listing.price_from ?? 0)}</span>
                {unit && <span className="text-muted"> {unit}</span>}
              </>
            )}
          </p>
          <Link href={`/publicacion/${listing.slug}`} className="btn btn-primary shrink-0 whitespace-nowrap !px-5 !py-2 text-sm">
            Ver más
          </Link>
        </div>
      </div>
    </article>
  );
}
