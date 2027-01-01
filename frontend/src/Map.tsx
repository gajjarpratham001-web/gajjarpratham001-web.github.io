import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import { type Point, fmt, palette } from "./data";
export type Link = { a: Point; b: Point; label: string };
const xy = (p: Point): L.LatLngTuple => [p.lat!, p.lon!];
const colors: Record<string, string> = {
  Tube: palette[0],
  Cycle: palette[1],
  Bus: "#df4654",
  Rail: palette[2],
  Dlr: palette[3],
};
function text(v: string) {
  const t = document.createElement("div");
  t.textContent = v;
  return t;
}
export default function MapPanel({
  points,
  links = [],
  heat = false,
  cluster = true,
}: {
  points: Point[];
  links?: Link[];
  heat?: boolean;
  cluster?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null),
    [failed, fail] = useState(false);
  useEffect(() => {
    const map = L.map(ref.current!, {
      scrollWheelZoom: false,
      preferCanvas: true,
      zoomAnimation: false,
      fadeAnimation: false,
      trackResize: false,
    }).setView([51.509, -0.119], 12);

    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      },
    );
    tiles
      .on("tileerror", () => fail(true))
      .on("tileload", () => fail(false))
      .addTo(map);
    const group = L.markerClusterGroup({
      maxClusterRadius: 54,
      animate: false,
      showCoverageOnHover: false,
      iconCreateFunction: (g) =>
        L.divIcon({
          className: "cluster",
          html: String(g.getChildCount()),
          iconSize: [34, 34],
        }),
    });
    const valid = points.filter((p) => p.lat && p.lon);
    const max = Math.max(1, ...valid.map((p) => p.value || 0));
    for (const l of links)
      if (l.a.lat && l.b.lat)
        L.polyline([xy(l.a), xy(l.b)], {
          color: palette[0],
          weight: 3,
          opacity: 0.7,
        })
          .bindTooltip(text(l.label))
          .addTo(map);
    for (const p of valid) {
      const color = colors[p.mode],
        size = 12 + Math.round(Math.sqrt((p.value || 0) / max) * 15);
      const label =
        p.name +
        " · " +
        p.mode +
        (p.value !== undefined ? " · " + fmt(p.value) : "");
      const popup = text(
        label +
          "\n" +
          (p.detail || "") +
          "\n" +
          (p.borough || "") +
          " " +
          (p.lines?.join(", ") || ""),
      );
      if (heat) {
        if (p.value)
          L.circleMarker(xy(p), {
            radius: size * 1.1,
            stroke: false,
            fillOpacity: 0.42,
            fillColor: p.value > max * 0.55 ? "#ee455e" : "#f9982c",
          })
            .bindTooltip(text(label))
            .bindPopup(popup)
            .addTo(map);
      } else {
        const m = L.marker(xy(p), {
          title: label,
          icon: L.divIcon({
            className: "pin",
            html: '<i style="background:' + color + '"></i>',
            iconSize: [size, size],
          }),
        }).bindPopup(popup);
        if (cluster) group.addLayer(m);
        else m.addTo(map);
      }
    }
    if (cluster && !heat) group.addTo(map);
    if (valid.length && valid.length < 100)
      map.fitBounds(L.latLngBounds(valid.map(xy)), {
        padding: [30, 30],
        maxZoom: 15,
      });
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(ref.current!);
    return () => {
      ro.disconnect();
      map.stop();
      map.remove();
    };
  }, [points, links, heat, cluster]);
  return (
    <>
      {!points.length && <p>No matching mapped locations.</p>}
      <div className="map" ref={ref} aria-label="London transport map" />
      {failed && (
        <small>
          Map tiles unavailable. Location markers use TfL coordinates.
        </small>
      )}
      <div className="legend">
        {Object.entries(colors)
          .filter(([k]) => points.some((p) => p.mode === k))
          .map(([k, c]) => (
            <span key={k}>
              <i style={{ background: heat ? "orange" : c }} />
              {k}
            </span>
          ))}
      </div>
    </>
  );
}
