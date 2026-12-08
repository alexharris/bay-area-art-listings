"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { MapContainer, TileLayer, CircleMarker, Tooltip, ZoomControl, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const SF = [37.7749, -122.4194];

// Re-fit when the county changes. With `focus`, centre on that one venue instead.
function Fit({ county, points, focus }) {
  const map = useMap();
  useEffect(() => {
    // A hidden (zero-size) map can't compute a view
    if (!map.getSize().x) return;
    if (focus) {
      map.setView([focus.lat, focus.lng], 14);
      return;
    }
    if (!county || points.length === 0) {
      map.flyTo(SF, 9, { duration: 0.8 });
      return;
    }
    map.flyToBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), {
      padding: [60, 60],
      maxZoom: 14,
      duration: 1,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [county, focus?.lat, focus?.lng]);
  return null;
}

// "View in Map": zoom in on one venue and show its name. Runs after Fit, so it wins
// when both fire on mount (the phone map mounts right as a target is chosen).
function FlyToTarget({ target, markers }) {
  const map = useMap();
  useEffect(() => {
    if (!target || !map.getSize().x) return;
    map.flyTo([target.lat, target.lng], 15, { duration: 0.8 });
    map.once("moveend", () => markers.current[target.name]?.openTooltip());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.at]);
  return null;
}

// points: [{ name, slug, lat, lng, count? }]
export default function VenueMapClient({ points, county = "", focus = null, target = null }) {
  const router = useRouter();
  const markers = useRef({});
  return (
    <MapContainer
      center={focus ? [focus.lat, focus.lng] : SF}
      zoom={focus ? 14 : 9}
      scrollWheelZoom
      zoomControl={false}
      className="h-full w-full"
    >
      {/* Top-left is taken by the county dropdown */}
      <ZoomControl position="bottomright" />
      <TileLayer
        attribution='&copy; <a href="https://stadiamaps.com/">Stadia Maps</a>, &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="http://openstreetmap.org">OpenStreetMap</a> contributors'
        url="https://tiles.stadiamaps.com/tiles/osm_bright/{z}/{x}/{y}{r}.png"
      />
      <Fit county={county} points={points} focus={focus} />
      <FlyToTarget target={target} markers={markers} />
      {points.map((p) => (
        <CircleMarker
          key={p.name}
          ref={(m) => {
            if (m) markers.current[p.name] = m;
            else delete markers.current[p.name];
          }}
          center={[p.lat, p.lng]}
          radius={target?.name === p.name ? 10 : 6}
          pathOptions={
            target?.name === p.name
              ? { color: "#000", weight: 2, fillColor: "#edcf25", fillOpacity: 1 }
              : { color: "#000", weight: 1, fillColor: "#000", fillOpacity: 0.85 }
          }
          eventHandlers={p.slug ? { click: () => router.push(`/v2/location/${p.slug}`) } : undefined}
        >
          <Tooltip direction="top" offset={[0, -8]}>
            {p.name}
            {p.count ? ` · ${p.count}` : ""}
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
