import Header from "./components/Header";
import DashedRule from "./components/DashedRule";
import { NavTracker } from "./components/BackButton";
import { MapProvider, MapFrame } from "./components/MapFrame";

// Experimental front-end rebuild. Lives outside the (site) route group so it
// inherits only the root layout (globals.css, analytics) and none of the
// current site's chrome. Kept out of search results while it's in progress.

export const metadata = {
  title: "v2",
  robots: { index: false, follow: false },
};

// The map lives here, not in the pages, so it stays loaded while you navigate (see MapFrame)
export default function V2Layout({ children }) {
  return (
    <div className={`flex min-h-dvh flex-col bg-white font-[Arial,Helvetica,sans-serif] px-2 pt-2 text-black lg:h-dvh lg:px-[23px] lg:pb-[15px] lg:pt-[12px]`}>
      <NavTracker />
      <Header />
      <DashedRule className="mt-[8px] text-[#b9b9b9] lg:mt-[10px]" />
      <div className="flex flex-1 flex-col pt-[12px] lg:min-h-0 lg:pt-[11px]">
        <MapProvider>
          <MapFrame>{children}</MapFrame>
        </MapProvider>
      </div>
    </div>
  );
}
