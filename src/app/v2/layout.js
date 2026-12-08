import { Inter } from "next/font/google";
import Header from "./components/Header";
import DashedRule from "./components/DashedRule";
import { NavTracker } from "./components/BackButton";

// Experimental front-end rebuild. Lives outside the (site) route group so it
// inherits only the root layout (globals.css, analytics) and none of the
// current site's chrome. Kept out of search results while it's in progress.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "v2",
  robots: { index: false, follow: false },
};

export default function V2Layout({ children }) {
  return (
    <div className={`${inter.variable} min-h-screen bg-white px-2 pt-2 text-black lg:px-[23px] lg:pt-[25px]`}>
      <NavTracker />
      <Header />
      <DashedRule className="mt-[9px] text-[#b9b9b9] lg:mt-[13px]" />
      <div className="pt-[12px] lg:pt-[11px]">{children}</div>
    </div>
  );
}
