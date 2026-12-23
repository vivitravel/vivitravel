"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  lat: number;
  lng: number;
  title?: string;
  className?: string;
};

export function MapboxMap({ lat, lng, title, className = "h-64 w-full rounded-card" }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  // La librería del mapa pesa ~500 KB y frena la página: se baja recién cuando el mapa está por aparecer en pantalla
  // y la persona ya empezó a usar la página (o pasaron unos segundos), para no competir con la carga inicial.
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!container.current || !token) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    let visible = false;
    let ready = false;
    const check = () => {
      if (visible && ready) {
        setNear(true);
        cleanup();
      }
    };
    const markReady = () => {
      ready = true;
      check();
    };
    const events = ["scroll", "pointerdown", "touchstart", "keydown"] as const;
    const timer = setTimeout(markReady, 6000);
    events.forEach((e) => window.addEventListener(e, markReady, { once: true, passive: true }));
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        check();
      },
      { rootMargin: "100px" },
    );
    observer.observe(container.current);
    function cleanup() {
      clearTimeout(timer);
      observer.disconnect();
      events.forEach((e) => window.removeEventListener(e, markReady));
    }
    return cleanup;
  }, [token]);

  useEffect(() => {
    if (!near || !container.current || !token) return;

    let map: mapboxgl.Map;
    // Si el efecto se limpia antes de que cargue la librería, no hay que crear el mapa.
    let cancelled = false;
    import("mapbox-gl").then((mapboxgl) => {
      import("mapbox-gl/dist/mapbox-gl.css");
      if (cancelled) return;
      mapboxgl.default.accessToken = token;
      map = new mapboxgl.default.Map({
        container: container.current!,
        style: "mapbox://styles/mapbox/outdoors-v12",
        center: [lng, lat],
        zoom: 13,
        attributionControl: false,
      });
      map.addControl(new mapboxgl.default.AttributionControl({ compact: true }));
      new mapboxgl.default.Marker({ color: "#087F9D" })
        .setLngLat([lng, lat])
        .setPopup(title ? new mapboxgl.default.Popup({ offset: 25 }).setText(title) : undefined)
        .addTo(map);
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [near, lat, lng, title, token]);

  if (!token) return null;

  return <div ref={container} className={`${className} bg-surface`} />;
}
