import type { JsonLdNode } from "@/lib/jsonld";

// Serializa datos estructurados escapando "<" para que un texto no pueda cerrar el <script>.
export function JsonLd({ data }: { data: JsonLdNode | JsonLdNode[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
