"use client";

import dynamic from "next/dynamic";

// Which map to draw: "gl" is the self-hosted vector map (VenueMapGL, MapLibre + a
// PMTiles file in /public), "leaflet" the Stadia raster tiles (VenueMapClient).
// Both take the same props.
const ENGINE = "gl";

// Both touch window, so the map only renders in the browser
const loading = () => <div className="h-full w-full bg-[#f2f2f2]" />;
const VenueMap =
  ENGINE === "gl"
    ? dynamic(() => import("./VenueMapGL"), { ssr: false, loading })
    : dynamic(() => import("./VenueMapClient"), { ssr: false, loading });

export default VenueMap;
