"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import VenueMap from "./VenueMap";

// On desktop one Leaflet map lives in the v2 layout, beside the page, and stays mounted
// as you move between pages: only the left column changes. Pages describe what the map
// should show by rendering <MapView>. On phones there's no room beside the page, so
// <MapView> draws its own map inline instead, where the page puts it.

// Changes rarely (once on load), so pages can read it without re-rendering on every map change
const MapControl = createContext(null);
// The current map props; only the frame reads it
const MapState = createContext(null);

// Pages with no map: the column takes the full width and the map is hidden (not
// unmounted, so coming back doesn't reload it)
const NO_MAP = ["/v2/about"];

export function MapProvider({ children }) {
  const [view, setView] = useState(null);
  const [overlayEl, setOverlayEl] = useState(null);
  const [isDesktop, setIsDesktop] = useState(null); // null until we know, on the client

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const [control] = useState(() => ({ setView, setOverlayEl }));
  return (
    <MapControl.Provider value={{ ...control, overlayEl, isDesktop }}>
      <MapState.Provider value={view}>{children}</MapState.Provider>
    </MapControl.Provider>
  );
}

export function useIsDesktop() {
  return useContext(MapControl).isDesktop;
}

// Page column on the left, the shared map on the right (desktop)
export function MapFrame({ children }) {
  const pathname = usePathname();
  const { isDesktop, setOverlayEl } = useContext(MapControl);
  const view = useContext(MapState);
  const noMap = NO_MAP.includes(pathname);

  return (
    <div className={`flex flex-1 flex-col gap-[24px] lg:flex-row lg:gap-[16px] ${noMap ? "" : "lg:min-h-[600px]"}`}>
      <div className={`flex w-full min-w-0 flex-1 flex-col ${noMap ? "" : "lg:w-[581px] lg:flex-none"}`}>
        {children}
      </div>
      <div className={`relative min-w-0 flex-1 ${noMap ? "hidden" : "hidden lg:block"}`}>
        {/* Rendered once a page has said what to show, so the first view is the right one */}
        {isDesktop && view && <VenueMap {...view} />}
        {/* Page controls drawn over the map (e.g. the county picker) are portalled here */}
        <div ref={setOverlayEl} />
      </div>
    </div>
  );
}

// What the map shows for this page: points, plus optional fitKey (what the
// list is narrowed to: the map fits the points when it changes, or shows the whole region
// when it's ""), focus
// (centre on one venue), highlight (venue name drawn in purple) and target ("View in
// Map" fly-to). defaultLabel names and colours the dots (what the page lists:
// Exhibition, Event or Location). remember: note the map's position as it moves, for
// coming Back to this page; camera: the position to reopen at then. me: this device's
// position, when Near Me is on. children are controls drawn over the map's top-left corner.
// Phones: drawn inline in a box with className, and only when `mobile` is true.
export function MapView({ points, fitKey = "", focus = null, target = null, highlight = null, defaultLabel = "Location", camera = null, me = null, remember = false, mobile = true, className = "", children }) {
  const { setView, overlayEl, isDesktop } = useContext(MapControl);

  useEffect(() => {
    if (isDesktop) setView({ points, fitKey, focus, target, highlight, defaultLabel, camera, me, remember });
  }, [isDesktop, setView, points, fitKey, focus, target, highlight, defaultLabel, camera, me, remember]);

  if (isDesktop) return overlayEl && children ? createPortal(children, overlayEl) : null;
  if (isDesktop === false && mobile) {
    return (
      <div className={`relative ${className}`}>
        <div className="absolute inset-0">
          <VenueMap points={points} fitKey={fitKey} focus={focus} target={target} highlight={highlight} defaultLabel={defaultLabel} camera={camera} me={me} remember={remember} />
        </div>
        {children}
      </div>
    );
  }
  return null;
}
