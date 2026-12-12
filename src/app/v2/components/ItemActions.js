"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Icon buttons get a 32px tap area around a smaller icon, so they're easy to hit on a
// phone. Rows of them pull in by the padding (-ml/-mr) to keep the icon itself lined up.
const iconButton = "flex size-[32px] items-center justify-center rounded-full hover:bg-[#f5f5f5]";

// Favorites aren't wired up in v2 yet
export function StarButton({ label = "Star exhibition" }) {
  return (
    <button type="button" aria-label={label} className={iconButton}>
      <img src="/v2/icons/star.svg" alt="" width={22} height={22} />
    </button>
  );
}

// Copy text, falling back to a hidden textarea where the async clipboard API is missing
// (insecure origins, older browsers). Resolves true if it worked.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.setAttribute("readonly", "");
      el.style.cssText = "position:fixed;top:-9999px;opacity:0";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

// The system share sheet wherever the browser has one (iPhone, iPad, Mac Safari and
// Chrome), as on the live site; elsewhere the link is copied, with a "Link copied" note.
// `path` is the item's own page, whose preview tags give iMessage and other apps its
// title, dates and image.
export function ShareButton({ title, path }) {
  const [note, setNote] = useState("");
  const [visible, setVisible] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  function flash(text) {
    setNote(text);
    setVisible(true);
    clearTimeout(timer.current);
    // The text stays put while it fades out
    timer.current = setTimeout(() => setVisible(false), 1500);
  }

  async function share() {
    const url = `${window.location.origin}${path}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return; // sheet dismissed
        // Anything else (no permission, unsupported data): copy instead
      }
    }
    flash((await copyText(url)) ? "Link copied" : "Couldn't copy link");
  }

  return (
    <span className="relative inline-flex">
      <button type="button" aria-label="Share" title="Share" onClick={share} className={iconButton}>
        <img src="/v2/icons/share.svg" alt="" width={18} height={18} className="-mt-[1px]" />
      </button>
      <span
        role="status"
        aria-live="polite"
        className={`pointer-events-none absolute bottom-full left-1/2 mb-[2px] -translate-x-1/2 whitespace-nowrap rounded bg-gray-800 px-2 py-1 text-xs text-white transition-opacity ${visible ? "opacity-100" : "opacity-0"}`}
      >
        {note}
      </span>
    </span>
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
      className="flex h-[30px] items-center rounded-[16px] bg-[#f5f5f5] px-[14px] font-[Arial,Helvetica,sans-serif] text-[13px] hover:bg-[#ebebeb]"
    >
      View in Map
    </button>
  );
}

// A count of what's listed for an item ("2 Events"), linking to the page that lists
// them. Dashed outline and grey text, so it doesn't look like the filled grey buttons
// beside it. Same height and text size as those buttons.
export function CountBadge({ count, noun, href }) {
  return (
    <Link
      href={href}
      className="flex h-[30px] items-center rounded-[16px] border border-dashed border-[#b9b9b9] px-[12px] font-[Arial,Helvetica,sans-serif] text-[13px] text-[#6b6b6b] hover:text-black hover:underline"
    >
      {count} {noun}
      {count === 1 ? "" : "s"}
    </Link>
  );
}
