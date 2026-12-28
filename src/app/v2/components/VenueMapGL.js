"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import { layers, namedFlavor } from "@protomaps/basemaps";
import "maplibre-gl/dist/maplibre-gl.css";
import { arial } from "../lib/format";

// Self-hosted vector map. The Bay Area basemap is one PMTiles file in /public (cut from
// OpenStreetMap by Protomaps, zooms 0-13; MapLibre draws past 13 by scaling the shapes),
// and label fonts sit next to it, so nothing comes from a map service. The browser
// fetches only the byte ranges of the file it needs, and caches them.
// Kept small enough for git (~22 MB): zoom 13 only, and without the layers this map
// doesn't need: buildings, green space (landuse, landcover) and points of interest.
// The full zoom-13 file is ~46 MB; zoom 14 is ~114 MB, over GitHub's 100 MB limit.
// Rebuild with pmtiles and tile-join (Homebrew: pmtiles, tippecanoe):
//   pmtiles extract https://build.protomaps.com/<YYYYMMDD>.pmtiles full.pmtiles \
//     --bbox=-123.1,36.9,-121.0,39.0 --maxzoom=13
//   tile-join -pk -f --exclude-layer=pois --exclude-layer=buildings \
//     --exclude-layer=landuse --exclude-layer=landcover -o slim.pmtiles full.pmtiles
//   # tile-join resets the file's bounds to the whole world; cut again to restore them
//   pmtiles extract slim.pmtiles public/v2/map/bay-area.pmtiles --bbox=-123.1,36.9,-121.0,39.0
// Same props as VenueMapClient (the Leaflet version), so VenueMap can switch between them.

const SF = [-122.4194, 37.7749];

// The area the map file covers (the --bbox it was cut with). Panning stops at its edges,
// and zooming out stops once the view would show past them, so there's never blank map.
const BOUNDS = [[-123.1, 36.9], [-121.0, 39.0]];

// Zoom levels, matching furthertriennial.org (Mapbox GL, same zoom scale): the whole region at
// 8, a venue at 14, and no closer than 18. The map file's detail stops at 13; past
// that MapLibre enlarges its shapes, which stays sharp.
const Z = { region: 8, venue: 14, max: 18 };

// How long each move takes (ms). Kept unhurried so you can follow where the map goes.
const DURATION = { venue: 1600, region: 1100, fit: 1300, target: 1100 };

// Room around the results when fitting them (px), so none sits under the county picker
// (top) or the legend (bottom)
const FIT_PADDING = { top: 75, bottom: 110, left: 40, right: 60 };

// Open today is ocean blue, closed today yellow: 3.4:1 apart in lightness, so the
// difference shows without colour vision (WCAG 1.4.1). Blue and yellow are also the
// pair most colour-blind people can still tell apart.
const COLORS = { open: "#0072B2", closed: "#EDCF25", inactive: "#D4D4D4", highlight: "#E020F0" };
const dot = (p) => (p.inactive ? COLORS.inactive : p.open ? COLORS.open : COLORS.closed);

// Register the pmtiles:// protocol once per page
let protocolAdded = false;
function addProtocol() {
  if (protocolAdded) return;
  maplibregl.addProtocol("pmtiles", new Protocol().tile);
  protocolAdded = true;
}

function basemapStyle() {
  const origin = window.location.origin;
  return {
    version: 8,
    glyphs: `${origin}/v2/map/fonts/{fontstack}/{range}.pbf`,
    sources: {
      protomaps: {
        type: "vector",
        url: `pmtiles://${origin}/v2/map/bay-area.pmtiles`,
        attribution:
          '<a href="https://protomaps.com">Protomaps</a> © <a href="https://openstreetmap.org">OpenStreetMap</a>',
      },
    },
    layers: layers("protomaps", namedFlavor("light"), { lang: "en" }).filter(
      (l) =>
        // The basemap's own points of interest and road arrows need an icon sprite; our
        // venue dots are the points of interest here, so leave those layers out
        !l.layout?.["icon-image"] &&
        // and the layers for data cut from the map file (see the top of this file), which
        // would only be set up to draw nothing
        !UNUSED.has(l["source-layer"])
    ).map(holdBack),
  };
}

// Show detail as you zoom in, like furthertriennial.org: at the whole-region view only
// land, water, highways and major roads are drawn, and no names, which are the costliest
// things to draw. Each entry is the zoom a layer starts at (a layer's own later start wins).
const FROM_ZOOM = [
  [/^roads_labels_/, 11],
  [/^(places_|water_label_|water_waterway_label|earth_label_)/, 11],
  [/^roads_(tunnels_|bridges_)/, 12],
  [/^roads_(runway|taxiway|pier|rail)$/, 12],
  [/^roads_(link|minor)/, 12],
  [/^roads_other/, 13],
];
function holdBack(l) {
  const from = FROM_ZOOM.find(([re]) => re.test(l.id))?.[1];
  // Bridged highways stay: they're part of the highway lines at every zoom
  if (from == null || l.id === "roads_bridges_highway") return l;
  return { ...l, minzoom: Math.max(l.minzoom ?? 0, from) };
}

// Data cut from bay-area.pmtiles; "buildings" also carries the address labels
const UNUSED = new Set(["buildings", "landuse", "landcover"]);

// One GeoJSON feature per venue. `rank` orders the dots: grey at the bottom, then yellow,
// then blue (so today's few aren't buried in a cluster), the "View in Map" target and
// the page's own venue on top.
function toGeoJSON(points, target, highlight) {
  return {
    type: "FeatureCollection",
    features: points.map((p) => {
      const isHighlight = highlight === p.name;
      const isTarget = target?.name === p.name;
      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: [p.lng, p.lat] },
        properties: {
          name: p.name,
          slug: p.slug ?? "",
          color: isHighlight ? COLORS.highlight : dot(p),
          // 1px dark grey border on every dot; the "View in Map" target gets a 2px black one
          stroke: isTarget && !isHighlight ? "#000" : "#555",
          strokeWidth: isTarget && !isHighlight ? 2 : 1,
          radius: isHighlight || isTarget ? 28 : 20,
          rank: isHighlight ? 4 : isTarget ? 3 : p.inactive ? 0 : p.open ? 2 : 1,
        },
      };
    }),
  };
}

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
      className={`${arial} pointer-events-none absolute bottom-[26px] left-[10px] z-[1] flex flex-col gap-[8px] max-w-[calc(100%-20px)] rounded-[10px] bg-white px-[12px] py-[8px] text-[14px] leading-[1.15] sm:max-w-[280px]`}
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

export default function VenueMapGL({ points, fitKey = "", focus = null, target = null, highlight = null, defaultLabel = "Location" }) {
  // The "View in Map" venue is marked like a detail page's own venue: large, purple and
  // named in the legend
  highlight = highlight ?? target?.name ?? null;
  const router = useRouter();
  const container = useRef(null);
  const mapRef = useRef(null);
  const hoverTip = useRef(null);
  const targetTip = useRef(null);
  const [loaded, setLoaded] = useState(false);

  // Create the map once
  useEffect(() => {
    addProtocol();
    const map = new maplibregl.Map({
      container: container.current,
      style: basemapStyle(),
      center: focus ? [focus.lng, focus.lat] : SF,
      zoom: focus ? Z.venue : Z.region,
      maxZoom: Z.max,
      maxBounds: BOUNDS,
      attributionControl: { compact: true },
      dragRotate: false,
      // Resizing is handled below, with a ResizeObserver
      trackResize: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    // The canvas takes keyboard focus (arrows pan, + and - zoom); say so, and that the
    // list has the same venues for anyone who can't use the map
    map.getCanvas().setAttribute("aria-label", "Map of the venues listed. Arrow keys pan, plus and minus zoom. Every venue here is also in the list.");
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    mapRef.current = map;

    map.on("load", () => {
      map.addSource("venues", { type: "geojson", data: toGeoJSON([], null, null) });
      // Soft shadow under each dot, like the Leaflet map's drop-shadow(0 1px 2px
      // rgba(0,0,0,0.35)): a dark circle 5px wider than the dot, nudged 1.5px down, fading
      // softly over its outer 8px (so the fade starts just under the dot's edge).
      // circle-blur is a fraction of the radius, hence the division.
      map.addLayer({
        id: "venue-shadow",
        type: "circle",
        source: "venues",
        layout: { "circle-sort-key": ["get", "rank"] },
        paint: {
          "circle-radius": ["+", ["get", "radius"], 5],
          "circle-color": "#000",
          "circle-opacity": 0.35,
          "circle-blur": ["/", 8, ["+", ["get", "radius"], 5]],
          "circle-translate": [0, 1.5],
        },
      });
      map.addLayer({
        id: "venue-dots",
        type: "circle",
        source: "venues",
        layout: { "circle-sort-key": ["get", "rank"] },
        paint: {
          "circle-radius": ["get", "radius"],
          "circle-color": ["get", "color"],
          "circle-stroke-color": ["get", "stroke"],
          "circle-stroke-width": ["get", "strokeWidth"],
        },
      });

      // Name on hover, like the Leaflet tooltips
      hoverTip.current = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 22, className: "venue-tip" });
      map.on("mousemove", "venue-dots", (e) => {
        map.getCanvas().style.cursor = "pointer";
        const f = e.features[0];
        hoverTip.current.setLngLat(f.geometry.coordinates).setText(f.properties.name).addTo(map);
      });
      map.on("mouseleave", "venue-dots", () => {
        map.getCanvas().style.cursor = "";
        hoverTip.current.remove();
      });
      map.on("click", "venue-dots", (e) => {
        const slug = e.features[0].properties.slug;
        if (slug) router.push(`/v2/location/${slug}`);
      });
      setLoaded(true);
    });

    // The map stays mounted across pages and can be hidden (About) or resized
    // Resizing the canvas clears it, and MapLibre would only repaint on the next frame,
    // so the map flashed blank while the window was dragged. Repaint straight away
    // instead: ResizeObserver runs before the browser paints, so no blank frame shows.
    const ro = new ResizeObserver(() => {
      map.resize();
      if (map.isStyleLoaded()) map.redraw();
    });
    ro.observe(container.current);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dots
  useEffect(() => {
    if (!loaded) return;
    mapRef.current.getSource("venues").setData(toGeoJSON(points, target, highlight));
  }, [loaded, points, target, highlight]);

  // Fit the results when what the list is narrowed to changes (county, filters, search,
  // dates); with `focus`, fly to that one venue instead. A "View in Map" venue has its
  // own move, below.
  useEffect(() => {
    const map = mapRef.current;
    if (!loaded || target || !map.getContainer().clientWidth) return;
    if (focus) {
      map.flyTo({ center: [focus.lng, focus.lat], zoom: Z.venue, duration: DURATION.venue });
    } else if (!fitKey || points.length === 0) {
      map.flyTo({ center: SF, zoom: Z.region, duration: DURATION.region });
    } else {
      const b = new maplibregl.LngLatBounds();
      for (const p of points) b.extend([p.lng, p.lat]);
      map.fitBounds(b, { padding: FIT_PADDING, maxZoom: Z.venue, duration: DURATION.fit });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, fitKey, focus?.lat, focus?.lng]);

  // "View in Map": zoom in on one venue and show its name
  useEffect(() => {
    const map = mapRef.current;
    // The label belongs to the last target: drop it when the target changes or goes
    // away (e.g. on leaving the list page, since the map outlives it)
    targetTip.current?.remove();
    if (!loaded || !target) return;
    // Zoom in to the venue, but don't zoom out if already closer
    map.flyTo({ center: [target.lng, target.lat], zoom: Math.max(map.getZoom(), Z.venue), duration: DURATION.target });
    const showTip = () => {
      targetTip.current = new maplibregl.Popup({ closeButton: false, offset: 30, className: "venue-tip" })
        .setLngLat([target.lng, target.lat])
        .setText(target.name)
        .addTo(map);
    };
    map.once("moveend", showTip);
    return () => map.off("moveend", showTip);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, target?.at]);

  return (
    <div
      className={`relative h-full w-full bg-[#f2f2f2] ${arial} [&_.maplibregl-ctrl]:!font-[Arial,Helvetica,sans-serif] [&_.venue-tip_.maplibregl-popup-content]:rounded-[3px] [&_.venue-tip_.maplibregl-popup-content]:px-[6px] [&_.venue-tip_.maplibregl-popup-content]:py-[6px] [&_.venue-tip_.maplibregl-popup-content]:text-[12px] [&_.venue-tip_.maplibregl-popup-content]:shadow-[0_1px_3px_rgba(0,0,0,0.4)]`}
    >
      {/* h-full, not absolute inset-0: MapLibre's CSS makes its container position:relative */}
      <div ref={container} className="h-full w-full" />
      <Legend points={points} highlight={highlight} defaultLabel={defaultLabel} />
    </div>
  );
}
