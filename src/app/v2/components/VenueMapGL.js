"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import { layers, namedFlavor } from "@protomaps/basemaps";
import "maplibre-gl/dist/maplibre-gl.css";
import SectionShape from "./SectionShape";
import { rememberView } from "../lib/returnView";
import { arial, dotColor, mapColors, mapSection } from "../lib/format";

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
// Same props as VenueMapClient (the Leaflet version, which draws every marker round
// and doesn't reopen where it was left), so VenueMap can switch between them.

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

// Draws one marker (a shape with a 1px dark grey outline) and adds it to the map as an
// image, once per look; returns its name. Square for exhibitions, circle for events,
// triangle for venues, like the tabs. The square and triangle are sized to look about as
// big as a circle of `radius`, and the triangle sits with its centre of mass on the venue.
function markerImage(map, { section, color, radius }) {
  const id = [section, color, radius].join("|");
  if (map.hasImage(id)) return id;
  const ratio = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
  const half = Math.ceil(radius * 1.35) + 2; // room for the triangle's tip and the outline
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = half * 2 * ratio;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  ctx.translate(half, half);
  ctx.beginPath();
  if (section === "exhibitions") {
    const s = radius * 0.9;
    ctx.rect(-s, -s, s * 2, s * 2);
  } else if (section === "events") {
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
  } else {
    const h = radius * 1.95;
    const w = h * 1.12;
    ctx.moveTo(0, (-h * 2) / 3);
    ctx.lineTo(w / 2, h / 3);
    ctx.lineTo(-w / 2, h / 3);
    ctx.closePath();
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "#555";
  ctx.lineWidth = 1;
  ctx.stroke();
  map.addImage(id, ctx.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio: ratio });
  return id;
}

// One GeoJSON feature per venue. `rank` orders the dots: grey at the bottom, then pale
// (closed), then solid (open, so today's few aren't buried in a cluster), the "View in Map" target and
// the page's own venue on top.
function toGeoJSON(map, points, target, highlight, label) {
  const colors = mapColors(label);
  const section = mapSection(label);
  return {
    type: "FeatureCollection",
    features: points.map((p) => {
      const isHighlight = highlight === p.name;
      const isTarget = target?.name === p.name;
      const radius = isHighlight || isTarget ? 14 : 10;
      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: [p.lng, p.lat] },
        properties: {
          name: p.name,
          slug: p.slug ?? "",
          icon: markerImage(map, { section, color: isHighlight ? colors.highlight : dotColor(p, colors), radius }),
          radius,
          rank: isHighlight ? 4 : isTarget ? 3 : p.inactive ? 0 : p.open ? 2 : 1,
        },
      };
    }),
  };
}

function Legend({ me, points, highlight, defaultLabel }) {
  const colors = mapColors(defaultLabel);
  // Event dots are solid for an event happening today, not for the venue's hours
  const [closedLabel, openLabel] =
    defaultLabel === "Event"
      ? ["Event (upcoming)", "Event (today)"]
      : [`${defaultLabel} (closed today)`, `${defaultLabel} (open today)`];
  const rows = [
    ...(highlight ? [[colors.highlight, highlight]] : []),
    [colors.open, openLabel],
    ...(points.some((p) => !p.inactive && !p.open && p.name !== highlight) ? [[colors.closed, closedLabel]] : []),
    ...(points.some((p) => p.inactive) ? [[colors.inactive, "No exhibitions listed"]] : []),
  ];
  return (
    <div
      className={`${arial} pointer-events-none absolute bottom-[26px] left-[10px] z-[1] flex flex-col gap-[8px] max-w-[calc(100%-20px)] rounded-[10px] bg-white px-[12px] py-[8px] text-[14px] leading-[1.15] sm:max-w-[280px]`}
    >
      {rows.map(([color, label]) => (
        <div key={label} className="flex items-start gap-[8px]">
          <SectionShape section={mapSection(defaultLabel)} color={color} size={14} className="mt-[1px]" />
          {label}
        </div>
      ))}
      {me && (
        <div className="flex items-start gap-[8px]">
          <span className="mt-[1px] size-[14px] shrink-0 rounded-full border-[3px] border-white bg-black shadow-[0_0_0_1px_#555]" />
          You are here
        </div>
      )}
    </div>
  );
}

export default function VenueMapGL({ points, fitKey = "", focus = null, target = null, highlight = null, defaultLabel = "Location", camera = null, me = null, remember = false }) {
  // The "View in Map" venue is marked like a detail page's own venue: large, purple and
  // named in the legend
  highlight = highlight ?? target?.name ?? null;
  const router = useRouter();
  const container = useRef(null);
  const mapRef = useRef(null);
  const hoverTip = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const rememberRef = useRef(remember);
  rememberRef.current = remember;

  // Create the map once
  useEffect(() => {
    addProtocol();
    const map = new maplibregl.Map({
      container: container.current,
      style: basemapStyle(),
      center: camera?.center ?? (focus ? [focus.lng, focus.lat] : SF),
      zoom: camera?.zoom ?? (focus ? Z.venue : Z.region),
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
    map.on("move", () => {
      if (rememberRef.current) rememberView({ camera: { center: map.getCenter().toArray(), zoom: map.getZoom() } });
    });

    map.on("load", () => {
      map.addSource("venues", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      // The markers, each an image in its section's shape (see markerImage), drawn even
      // where they overlap
      map.addLayer({
        id: "venue-markers",
        type: "symbol",
        source: "venues",
        layout: {
          "icon-image": ["get", "icon"],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "symbol-sort-key": ["get", "rank"],
        },
      });
      // Invisible circles over them, for hovering and clicking: an image's own hit area is
      // its whole box, empty corners included. A little bigger than the markers,
      // which are small to tap.
      map.addLayer({
        id: "venue-dots",
        type: "circle",
        source: "venues",
        layout: { "circle-sort-key": ["get", "rank"] },
        paint: { "circle-radius": ["+", ["get", "radius"], 4], "circle-opacity": 0 },
      });

      // Name on hover, like the Leaflet tooltips
      hoverTip.current = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14, className: "venue-tip" });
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
    mapRef.current.getSource("venues").setData(toGeoJSON(mapRef.current, points, target, highlight, defaultLabel));
  }, [loaded, points, target, highlight, defaultLabel]);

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
      if (me) b.extend([me.lng, me.lat]);
      map.fitBounds(b, { padding: FIT_PADDING, maxZoom: Z.venue, duration: DURATION.fit });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, fitKey, focus?.lat, focus?.lng]);

  // "View in Map": zoom in on one venue. Its big purple dot and the legend name it, so
  // no label opens here: it would double up with the one shown on hover.
  useEffect(() => {
    if (!loaded || !target) return;
    const map = mapRef.current;
    // Zoom in to the venue, but don't zoom out if already closer
    map.flyTo({ center: [target.lng, target.lat], zoom: Math.max(map.getZoom(), Z.venue), duration: DURATION.target });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, target?.at]);

  // Near Me: a black dot where you are, which clicks pass through
  useEffect(() => {
    if (!loaded || !me) return;
    const el = document.createElement("div");
    el.className = "pointer-events-none size-[16px] rounded-full border-[3px] border-white bg-black shadow-[0_0_0_1px_#555]";
    const marker = new maplibregl.Marker({ element: el }).setLngLat([me.lng, me.lat]).addTo(mapRef.current);
    return () => marker.remove();
  }, [loaded, me]);

  // Coming Back to a list page: return to where the map was left. Last, so it replaces
  // any move the two effects above have just started.
  useEffect(() => {
    if (!loaded || !camera) return;
    mapRef.current.flyTo({ ...camera, duration: DURATION.region });
  }, [loaded, camera]);

  return (
    <div
      className={`relative h-full w-full bg-[#f2f2f2] ${arial} [&_.maplibregl-ctrl]:!font-[Arial,Helvetica,sans-serif] [&_.venue-tip_.maplibregl-popup-content]:rounded-[3px] [&_.venue-tip_.maplibregl-popup-content]:px-[6px] [&_.venue-tip_.maplibregl-popup-content]:py-[6px] [&_.venue-tip_.maplibregl-popup-content]:text-[12px] [&_.venue-tip_.maplibregl-popup-content]:shadow-[0_1px_3px_rgba(0,0,0,0.4)]`}
    >
      {/* h-full, not absolute inset-0: MapLibre's CSS makes its container position:relative */}
      <div ref={container} className="h-full w-full" />
      <Legend me={me} points={points} highlight={highlight} defaultLabel={defaultLabel} />
    </div>
  );
}
