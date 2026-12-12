"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { arial } from "../lib/format";

// Counts client-side page views in this tab. Lives in module scope, so it survives
// in-app navigation and resets on a full page load.
let pagesSeen = 0;

// Mounted once in the v2 layout
export function NavTracker() {
  const pathname = usePathname();
  useEffect(() => {
    pagesSeen += 1;
  }, [pathname]);
  return null;
}

// Goes back to the previous page in the site. Someone who landed here directly
// (nothing to go back to) goes to `fallbackHref` instead.
export default function BackButton({ fallbackHref }) {
  const router = useRouter();
  const goBack = () => (pagesSeen > 1 ? router.back() : router.push(fallbackHref));

  return (
    <button
      type="button"
      onClick={goBack}
      className={`${arial} flex h-[30px] items-center gap-[6px] self-start rounded-[10px] bg-[#f5f5f5] px-[12px] text-[12px] hover:bg-[#ebebeb]`}
    >
      <svg width="6" height="10" viewBox="0 0 6 10" aria-hidden="true">
        <path d="M5 1L1 5l4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </svg>
      Back
    </button>
  );
}
