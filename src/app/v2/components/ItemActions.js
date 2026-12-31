"use client";

import Link from "next/link";
import { dashedBox } from "./DashedRule";
import { useEffect, useRef, useState } from "react";
import { toggleStar, useIsStarred } from "../lib/stars";

// Icon buttons get a 32px tap area around a smaller icon, so they're easy to hit on a
// phone. Rows of them pull in by the padding (-ml/-mr) to keep the icon itself lined up.
const iconButton = "flex size-[32px] items-center justify-center rounded-full hover:bg-[#f5f5f5]";

// The star outline, in a 20x20 box
export const STAR_PATH =
  "M10 1.66667L12.575 6.88333L18.3333 7.725L14.1667 11.7833L15.15 17.5167L10 14.8083L4.85 17.5167L5.83333 11.7833L1.66667 7.725L7.425 6.88333L10 1.66667Z";

// Stars an exhibition, event or venue on this device (see lib/stars). The Starred button (in the FILTERS
// pane on phones) lists them. Filled in yellow; outline until stored stars have loaded.
// The yellow is too pale against white (1.6:1) to show the state alone (WCAG 1.4.11),
// so a starred star's outline is also drawn heavier.
// The name stays "Star …" either way; aria-pressed says whether it's on (a label that
// also flipped to "Unstar" would read as "Unstar, pressed", a double negative).
export function StarButton({ id, name }) {
  const starred = useIsStarred(id);
  return (
    <button
      type="button"
      aria-pressed={starred}
      aria-label={name ? `Star ${name}` : "Star exhibition"}
      title={starred ? "Unstar" : "Star"}
      onClick={() => toggleStar(id)}
      className={iconButton}
    >
      <svg width={22} height={22} viewBox="0 0 20 20" aria-hidden="true">
        <path
          d={STAR_PATH}
          fill={starred ? "#EDCF25" : "none"}
          stroke="#1E1E1E"
          strokeWidth={starred ? 1.75 : 1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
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
// title, dates and image. `noteBeside` puts the note to the button's left instead of above
// it, for a button in the top-right corner, where it would be cut off.
export function ShareButton({ title, path, noteBeside = false }) {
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
      <button type="button" aria-label={`Share ${title}`} title="Share" onClick={share} className={iconButton}>
        <img src="/v2/icons/share.svg" alt="" width={18} height={18} className="-mt-[1px]" />
      </button>
      <span
        role="status"
        aria-live="polite"
        className={`pointer-events-none absolute ${noteBeside ? "right-full top-1/2 mr-[2px] -translate-y-1/2" : "bottom-full left-1/2 mb-[2px] -translate-x-1/2"} whitespace-nowrap rounded bg-gray-800 px-2 py-1 text-xs text-white transition-opacity ${visible ? "opacity-100" : "opacity-0"}`}
      >
        {note}
      </span>
    </span>
  );
}

// Said after a link that opens in a new tab, so it doesn't happen unannounced
export function NewTab() {
  return <span className="sr-only"> (opens in new tab)</span>;
}

// Up-right arrow to the listing's own page on another site, opened in a new tab
export function ExternalLink({ url, label = "Open the venue's page for this show" }) {
  if (!url) return null;
  return (
    <a
      href={/^https?:\/\//.test(url) ? url : `https://${url}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} (opens in new tab)`}
      title={label}
      className="-m-[6px] flex size-[26px] shrink-0 items-center justify-center rounded-full hover:bg-[#f5f5f5]"
    >
      <img src="/v2/icons/arrow-up-right.svg" alt="" width={12} height={12} />
    </a>
  );
}

// Flies the map to this item's venue (on phones, switches to the map first). `name`
// (hidden, after the visible words) tells screen reader users which of the many.
export function ViewInMapButton({ onClick, name }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[30px] items-center rounded-[10px] bg-[#f5f5f5] px-[14px] font-[Arial,Helvetica,sans-serif] text-[13px] hover:bg-[#ebebeb]"
    >
      View in Map
      {name && <span className="sr-only">: {name}</span>}
    </button>
  );
}

// A count of what's listed for an item ("2 Events"), linking to the page that lists
// them. Dashed outline and grey text, so it doesn't look like the filled grey buttons
// beside it. Same height and text size as those buttons.
export function CountBadge({ count, noun, href, name }) {
  return (
    <Link
      href={href}
      style={dashedBox}
      className="flex h-[30px] items-center rounded-[10px] px-[12px] font-[Arial,Helvetica,sans-serif] text-[13px] text-[#6b6b6b] hover:text-black hover:underline"
    >
      {count} {noun}
      {count === 1 ? "" : "s"}
      {name && <span className="sr-only">: {name}</span>}
    </Link>
  );
}
