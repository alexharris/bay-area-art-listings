import Header from "./components/Header";
import DashedRule from "./components/DashedRule";
import { NavTracker } from "./components/BackButton";
import { MapProvider, MapFrame } from "./components/MapFrame";
import { V2_PUBLIC } from "./lib/seo";

// Experimental front-end rebuild. Lives outside the (site) route group so it
// inherits only the root layout (globals.css, analytics) and none of the
// current site's chrome. Kept out of search results until launch (V2_PUBLIC in lib/seo).
// Each page sets its own title, description and canonical URL (pageMetadata in lib/seo).

export const metadata = V2_PUBLIC ? {} : { robots: { index: false, follow: false } };

// The map lives here, not in the pages, so it stays loaded while you navigate (see MapFrame)
export default function V2Layout({ children }) {
  return (
    <div className={`flex min-h-dvh flex-col bg-white font-[Arial,Helvetica,sans-serif] px-2 pt-2 text-black lg:h-dvh lg:px-[23px] lg:pb-[15px] lg:pt-[12px]`}>
      <NavTracker />
      {/* Hidden until focused: the first Tab on any page offers to jump past the header */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[2000] focus:rounded-[10px] focus:bg-black focus:px-[12px] focus:py-[8px] focus:text-[12px] focus:uppercase focus:text-white"
      >
        Skip to content
      </a>
      <Header />
      <DashedRule className="mt-[8px] lg:mt-[10px]" />
      {/* tabIndex so the skip link moves focus here, not just the scroll position */}
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col pt-[12px] focus:outline-none lg:min-h-0 lg:pt-[11px]">
        <MapProvider>
          <MapFrame>{children}</MapFrame>
        </MapProvider>
      </main>
    </div>
  );
}
