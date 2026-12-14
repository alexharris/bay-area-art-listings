"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { MapContainer, TileLayer, CircleMarker, Tooltip, ZoomControl, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { arial } from "../lib/format";

const SF = [37.7749, -122.4194];

// Grey for venues with no exhibitions listed, blue for a show on view at a venue open
// today, yellow otherwise (closed today, or shows not open yet)
// Hot purple marks the venue a detail page is about
// Open today is ocean blue, closed today yellow: 3.4:1 apart in lightness, so the
// difference shows without colour vision (WCAG 1.4.1). Blue and yellow are also the
// pair most colour-blind people can still tell apart.
const COLORS = { open: "#0072B2", closed: "#EDCF25", inactive: "#D4D4D4", highlight: "#E020F0" };
const dot = (p) => (p.inactive ? COLORS.inactive : p.open ? COLORS.open : COLORS.closed);

// Bottom-left key. Blue always; yellow and grey only where such dots are on the map
// (grey: the Locations map and venue pages).
function Legend({ points, highlight, defaultLabel }) {
  // Event dots are blue for an event happening today, not for the venue's hours
  const [closedLabel, openLabel] =
    defaultLabel === "Event"
      ? ["Event (upcoming)", "Event (today)"]
      : [`${defaultLabel} (closed today)`, `${defaultLabel} (open today)`];
  const rows = [
    ...(highlight ? [[COLORS.highlight, highlight]] : []),
    [COLORS.open, openLabel],
    ...(points.some((p) => !p.inactive && !p.open && p.name !== highlight) ? [[COLORS.closed, closedLabel]] : []),
    ...(points.some((p) => p.inactive) ? [[COLORS.inactive, "No exhibitions listed"]] : []),
  ];
  return (
    <div
      className={`${arial} absolute bottom-[26px] left-[10px] z-[1000] flex flex-col gap-[8px] max-w-[calc(100%-20px)] rounded-[10px] bg-white px-[12px] py-[8px] text-[14px] leading-[1.15] sm:max-w-[280px]`}
    >
      {rows.map(([color, label]) => (
        <div key={label} className="flex items-start gap-[8px]">
          <span className="mt-[1px] h-[14px] w-[14px] shrink-0 rounded-full" style={{ backgroundColor: color }} />
          {label}
        </div>
      ))}
    </div>
  );
}

// Re-fit when the county changes. With `focus`, fly to that one venue instead.
function Fit({ county, points, focus }) {
  const map = useMap();
  useEffect(() => {
    // A hidden (zero-size) map can't compute a view
    if (!map.getSize().x) return;
    if (focus) {
      // Animated, since the map stays mounted between pages: opening an exhibition or
      // venue pans and zooms from wherever the map was to that venue
      map.flyTo([focus.lat, focus.lng], 14, { duration: 1.2 });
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

// The map stays mounted across pages and can be hidden (About) or resized, so keep
// Leaflet's idea of its size in step with the container
function TrackSize() {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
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

// Grey (inactive) dots sit beneath the others. Leaflet stacks layers in the order they
// were added, so restack whenever the set of points changes.
// The highlighted venue goes on top of everything.
function StackInactiveBelow({ points, markers, highlight }) {
  useEffect(() => {
    // Wait a frame: markers added in this render aren't on the map yet
    const id = requestAnimationFrame(() => {
      for (const p of points) if (p.inactive) markers.current[p.name]?.bringToBack();
      if (highlight) markers.current[highlight]?.bringToFront();
    });
    return () => cancelAnimationFrame(id);
  }, [points, markers, highlight]);
  return null;
}

// points: [{ name, slug, lat, lng, count?, open?, inactive? }]
// highlight: name of a venue to draw in purple (detail pages)
export default function VenueMapClient({ points, county = "", focus = null, target = null, highlight = null, defaultLabel = "Location" }) {
  // The "View in Map" venue is marked like a detail page's own venue: large, purple and
  // named in the legend
  highlight = highlight ?? target?.name ?? null;
  const router = useRouter();
  const markers = useRef({});
  return (
    <>
    <DotShadowFilter />
    <MapContainer
      center={focus ? [focus.lat, focus.lng] : SF}
      zoom={focus ? 14 : 9}
      scrollWheelZoom
      zoomControl={false}
      className="h-full w-full !font-[Arial,Helvetica,sans-serif] [&_.leaflet-control]:!font-[Arial,Helvetica,sans-serif] [&_.leaflet-tooltip]:!font-[Arial,Helvetica,sans-serif] [&_.leaflet-bar_a]:!font-[Arial,Helvetica,sans-serif] [&_.venue-dot]:[filter:url(#venue-dot-shadow)]"
    >
      {/* Top-left is taken by the county dropdown */}
      <ZoomControl position="bottomright" />
      <TileLayer
        attribution='&copy; <a href="https://stadiamaps.com/">Stadia Maps</a>, &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="http://openstreetmap.org">OpenStreetMap</a> contributors'
        url="https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.png"
      />
      <TrackSize />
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
          // Must be a prop, not in pathOptions: react-leaflet applies pathOptions with
          // setStyle(), which ignores className, so the class (and its shadow) only showed
          // in dev, where StrictMode re-adds every marker
          className="venue-dot"
          radius={target?.name === p.name || highlight === p.name ? 28 : 20}
          pathOptions={
            highlight === p.name
              ? { color: COLORS.highlight, weight: 1, fillColor: COLORS.highlight, fillOpacity: 1 }
              : target?.name === p.name
                ? { color: "#000", weight: 2, fillColor: dot(p), fillOpacity: 1 }
                : { color: dot(p), weight: 1, fillColor: dot(p), fillOpacity: 1 }
          }
          eventHandlers={p.slug ? { click: () => router.push(`/v2/location/${p.slug}`) } : undefined}
        >
          <Tooltip direction="top" offset={[0, target?.name === p.name || highlight === p.name ? -26 : -18]}>
            {p.name}
            {p.count ? ` · ${p.count}` : ""}
          </Tooltip>
        </CircleMarker>
      ))}
      <StackInactiveBelow points={points} markers={markers} highlight={highlight} />
      <Legend points={points} highlight={highlight} defaultLabel={defaultLabel} />
    </MapContainer>
    </>
  );
}

// Soft shadow under each dot, as an SVG filter. A CSS drop-shadow() on the dots works
// in Chrome but not Safari, which ignores CSS filter functions on shapes inside an SVG;
// filter: url(#…) pointing at a real <filter> works everywhere. Kept in the page at zero
// size (display:none would stop the filter from rendering).
function DotShadowFilter() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="pointer-events-none absolute">
      <defs>
        <filter id="venue-dot-shadow" x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
          {/* Equivalent of drop-shadow(0 1px 2px rgba(0,0,0,0.35)) */}
          <feGaussianBlur in="SourceAlpha" stdDeviation="1" />
          <feOffset dy="1" result="offset" />
          <feComponentTransfer in="offset" result="shadow">
            <feFuncA type="linear" slope="0.35" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}
