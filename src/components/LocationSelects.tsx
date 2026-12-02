"use client";

import { useState } from "react";
import type { SearchLocations } from "@/lib/data";

// Provincia primero y, según la provincia, la localidad o punto turístico.
export function LocationSelects({
  locations,
  provincia = "",
  localidad = "",
  className,
}: {
  locations: SearchLocations;
  provincia?: string;
  localidad?: string;
  className: string;
}) {
  const [province, setProvince] = useState(provincia);
  const localities = locations.find((l) => l.province === province)?.localities ?? [];

  return (
    <>
      <label className="block">
        <span className="sr-only">Provincia</span>
        <select name="provincia" value={province} onChange={(e) => setProvince(e.target.value)} className={className}>
          <option value="">Todas las provincias</option>
          {locations.map((l) => (
            <option key={l.province} value={l.province}>{l.province}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="sr-only">Localidad o punto turístico</span>
        <select
          key={province}
          name="localidad"
          defaultValue={province === provincia ? localidad : ""}
          disabled={!province}
          className={`${className} disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted`}
        >
          <option value="">{province ? "Todas las localidades" : "Elegí primero la provincia"}</option>
          {localities.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </label>
    </>
  );
}
