import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/lib/faq";

// Preguntas frecuentes con <details>: funcionan sin JavaScript y todo el texto está en el HTML.
// Emite también los datos estructurados FAQPage con las mismas preguntas (usar un solo <Faq> por página).
export function Faq({
  items,
  heading = "Preguntas frecuentes",
  className = "",
  jsonLd: withJsonLd = true,
}: {
  items: FaqItem[];
  heading?: string;
  className?: string;
  /** false si otra página ya publica las mismas preguntas como datos estructurados. */
  jsonLd?: boolean;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };

  return (
    <section aria-labelledby="faq-heading" className={`mx-auto max-w-3xl px-4 ${className}`}>
      <h2 id="faq-heading" className="reveal mb-5 text-2xl font-bold text-navy">{heading}</h2>
      <div className="space-y-3">
        {items.map((item) => (
          <details
            key={item.q}
            className="group reveal rounded-card border border-border-soft bg-white transition-shadow open:shadow-md"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-card px-5 py-4 font-semibold text-navy marker:content-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cyan [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 break-words">{item.q}</span>
              <ChevronDown
                className="h-5 w-5 shrink-0 text-turquoise transition-transform duration-200 group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <p className="px-5 pb-5 text-muted">{item.a}</p>
          </details>
        ))}
      </div>
      {withJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}
    </section>
  );
}
