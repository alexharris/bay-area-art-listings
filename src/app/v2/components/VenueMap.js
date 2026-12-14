"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Which map to draw: "gl" is the self-hosted vector map (VenueMapGL, MapLibre + a
// PMTiles file in /public), "leaflet" the Stadia raster tiles (VenueMapClient).
// Both take the same props.
const ENGINE = "gl";

// Both touch window, so the map only renders in the browser
const loading = () => <div className="h-full w-full bg-[#f2f2f2]" />;
const Engine =
  ENGINE === "gl"
    ? dynamic(() => import("./VenueMapGL"), { ssr: false, loading })
    : dynamic(() => import("./VenueMapClient"), { ssr: false, loading });

// The map is the heaviest thing on the page (MapLibre is ~270 KB of script, then WebGL
// setup), and on load it competed with hydrating hundreds of list cards for the main
// thread. So the first map waits until the browser is idle after the page has
// hydrated (at most 1.5s); maps drawn after that, like moving between pages, don't wait.
let idle = false;

function useIdle() {
  const [ready, setReady] = useState(idle);
  useEffect(() => {
    if (ready) return;
    const done = () => {
      idle = true;
      setReady(true);
    };
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(done, { timeout: 1500 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(done, 200); // Safari has no requestIdleCallback
    return () => clearTimeout(id);
  }, [ready]);
  return ready;
}

export default function VenueMap(props) {
  return useIdle() ? <Engine {...props} /> : loading();
}
