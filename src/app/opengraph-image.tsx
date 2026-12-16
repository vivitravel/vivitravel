import { ImageResponse } from "next/og";

export const alt = "Vivitravels | Viví más destinos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#092B4D",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", width: 160, height: 12, background: "#FF991F", borderRadius: 6, marginBottom: 40 }} />
        <div style={{ display: "flex", fontSize: 140, fontWeight: 700, letterSpacing: -3 }}>ViviTravels</div>
        <div style={{ display: "flex", fontSize: 56, color: "#FF991F", marginTop: 16 }}>Viví más destinos</div>
        <div style={{ display: "flex", fontSize: 30, color: "#7fd3e6", marginTop: 40 }}>
          Destinos, alojamientos y actividades en toda la Argentina
        </div>
        <div style={{ display: "flex", width: 400, height: 8, background: "#087F9D", borderRadius: 4, marginTop: 40 }} />
      </div>
    ),
    { ...size },
  );
}
