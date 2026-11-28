"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
// OpenStreetMap tiles via Leaflet. Free, no API key. Please respect the OSM tile usage policy for heavy traffic.
export default function MapView({ points, height = 320 }: { points: { lat: number; lng: number; label: string; href?: string }[]; height?: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: any; let alive = true;
    (async () => {
      const L = (await import("leaflet")).default; if (!alive || !el.current || !points.length) return;
      map = L.map(el.current).setView([points[0].lat, points[0].lng], 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19 }).addTo(map);
      const icon = L.divIcon({ html: "📍", className: "text-2xl", iconSize: [24, 24], iconAnchor: [12, 24] });
      const grp: any[] = [];
      for (const p of points) { const m = L.marker([p.lat, p.lng], { icon }).addTo(map); const d = document.createElement("div"); const a = document.createElement(p.href ? "a" : "span"); a.textContent = p.label; if (p.href) (a as HTMLAnchorElement).href = p.href; d.appendChild(a); m.bindPopup(d); grp.push(m); }
      if (points.length > 1) map.fitBounds(L.featureGroup(grp).getBounds().pad(0.2));
    })();
    return () => { alive = false; if (map) map.remove(); };
  }, [points]);
  if (!points.length) return null;
  return <div ref={el} style={{ height }} className="rounded-2xl overflow-hidden border z-0" role="img" aria-label="Map" />;
}
