"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMapType, Marker } from "mapbox-gl";
import { LocateFixed, MapPin } from "lucide-react";
import { inArgentina, parseCoords, type Coords } from "@/lib/geo";

const input =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-turquoise";

/** Elegir un punto: tocando el mapa (si hay Mapbox), con el GPS o pegando un link de Google Maps. */
export function LocationPicker({
  value,
  onChange,
}: {
  value: Coords | null;
  onChange: (c: Coords | null) => void;
}) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMapType | null>(null);
  const marker = useRef<Marker | null>(null);
  const [ready, setReady] = useState(false);
  const [pasted, setPasted] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const onChangeRef = useRef(onChange);
  const initial = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!token || !container.current) return;
    let cancelled = false;
    import("mapbox-gl").then(({ default: mapboxgl }) => {
      import("mapbox-gl/dist/mapbox-gl.css");
      if (cancelled || !container.current) return;
      mapboxgl.accessToken = token;
      const start = initial.current;
      const m = new mapboxgl.Map({
        container: container.current,
        style: "mapbox://styles/mapbox/outdoors-v12",
        center: start ? [start.lng, start.lat] : [-64, -38],
        zoom: start ? 14 : 3,
      });
      m.addControl(new mapboxgl.NavigationControl({ showCompass: false }));
      const pin = new mapboxgl.Marker({ color: "#087F9D", draggable: true });
      pin.on("dragend", () => {
        const { lat, lng } = pin.getLngLat();
        onChangeRef.current({ lat, lng });
      });
      m.on("click", (e) => onChangeRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
      map.current = m;
      marker.current = pin;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
  }, [token]);

  // Mueve el pin cuando cambia el valor (venga del mapa, del GPS o del link).
  useEffect(() => {
    const m = map.current;
    const pin = marker.current;
    if (!ready || !m || !pin) return;
    if (!value) {
      pin.remove();
      return;
    }
    pin.setLngLat([value.lng, value.lat]).addTo(m);
    m.easeTo({ center: [value.lng, value.lat], zoom: Math.max(m.getZoom(), 13) });
  }, [value, ready]);

  function applyPasted(text: string) {
    setPasted(text);
    if (!text.trim()) {
      setError(null);
      return;
    }
    const coords = parseCoords(text);
    if (coords) {
      onChange(coords);
      setError(null);
    } else {
      setError("No encontré la ubicación ahí. En Google Maps mantené apretado el lugar y copiá los dos números que aparecen.");
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Tu navegador no permite usar la ubicación.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (!inArgentina(coords)) {
          setError("Tu ubicación actual no está en Argentina. Pegá el link de Google Maps del lugar.");
          return;
        }
        setError(null);
        onChange(coords);
      },
      () => {
        setLocating(false);
        setError("No pudimos obtener tu ubicación. Revisá el permiso del navegador.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="space-y-3">
      {token && (
        <>
          <p className="text-sm text-muted">Tocá el mapa en el lugar exacto. Podés arrastrar el pin.</p>
          <div ref={container} className="h-64 w-full overflow-hidden rounded-xl border border-border-soft" />
        </>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className={input}
          value={pasted}
          onChange={(e) => applyPasted(e.target.value)}
          placeholder="Pegá el link de Google Maps o las coordenadas"
          aria-label="Link de Google Maps o coordenadas"
        />
        <button type="button" onClick={useMyLocation} disabled={locating} className="btn btn-ghost shrink-0 !py-2 text-sm disabled:opacity-60">
          <LocateFixed size={16} aria-hidden /> {locating ? "Buscando…" : "Estoy en el lugar"}
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      {value ? (
        <p className="flex flex-wrap items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800">
          <MapPin size={16} aria-hidden />
          Ubicación cargada ({value.lat.toFixed(5)}, {value.lng.toFixed(5)})
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${value.lat},${value.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            Comprobar
          </a>
          <button type="button" onClick={() => { onChange(null); setPasted(""); }} className="font-semibold underline">
            Quitar
          </button>
        </p>
      ) : (
        <p className="text-sm text-muted">Sin ubicación, tu publicación no aparece en el mapa ni en las rutas de los viajeros.</p>
      )}
    </div>
  );
}
