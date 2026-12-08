"use client";

import dynamic from "next/dynamic";

// Leaflet touches window, so the map only renders in the browser
const VenueMap = dynamic(() => import("./VenueMapClient"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#f2f2f2]" />,
});

export default VenueMap;
