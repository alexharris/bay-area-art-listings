"use client";

import Link from "next/link";

// Favorites aren't wired up in v2 yet
export function StarButton({ label = "Star exhibition" }) {
  return (
    <button type="button" aria-label={label}>
      <img src="/v2/icons/star.svg" alt="" width={20} height={20} />
    </button>
  );
}

export function ShareButton({ title, path }) {
  async function share() {
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      // Share sheet dismissed or clipboard blocked: nothing to do
    }
  }
  return (
    <button type="button" aria-label="Share" onClick={share} className="pt-[2px]">
      <img src="/v2/icons/share.svg" alt="" width={16} height={16} />
    </button>
  );
}

// Up-right arrow to the listing's own page on another site, opened in a new tab
export function ExternalLink({ url, label = "Open the venue's page for this show" }) {
  if (!url) return null;
  return (
    <a
      href={/^https?:\/\//.test(url) ? url : `https://${url}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="-m-[6px] flex size-[26px] shrink-0 items-center justify-center rounded-full hover:bg-[#f5f5f5]"
    >
      <img src="/v2/icons/arrow-up-right.svg" alt="" width={12} height={12} />
    </a>
  );
}

// Flies the map to this item's venue (on phones, switches to the map first)
export function ViewInMapButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[22px] items-center rounded-[16px] bg-[#f5f5f5] px-[10px] font-[Arial,Helvetica,sans-serif] text-[11px] hover:bg-[#ebebeb]"
    >
      View in Map
    </button>
  );
}

// A count of what's listed for an item ("2 Events"), linking to the page that lists
// them. Dashed outline and grey text, so it doesn't look like the filled grey buttons
// beside it.
export function CountBadge({ count, noun, href }) {
  return (
    <Link
      href={href}
      className="flex h-[20px] items-center rounded-[16px] border border-dashed border-[#b9b9b9] px-[8px] font-[Arial,Helvetica,sans-serif] text-[11px] text-[#6b6b6b] hover:text-black hover:underline"
    >
      {count} {noun}
      {count === 1 ? "" : "s"}
    </Link>
  );
}
