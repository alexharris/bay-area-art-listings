"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { arial } from "../lib/format";
import { googleCalendarUrl } from "../lib/calendar";

// A date that opens an "add to calendar" popover. options come from exhibitionOptions()
// or eventOptions() in lib/calendar. The popover is portalled to <body> and fixed in
// place, because list items use content-visibility, which would clip it. It follows its
// date as the page scrolls, and closes once the date leaves the screen.
export default function AddToCalendar({ options, children, className = "" }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const popRef = useRef(null);

  useLayoutEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);

    // Set on the element directly so following the scroll doesn't re-render
    const place = () => {
      const pop = popRef.current;
      const r = buttonRef.current?.getBoundingClientRect();
      if (!pop || !r) return;
      if (r.bottom < 0 || r.top > window.innerHeight) return close();
      const width = Math.min(280, window.innerWidth - 16);
      const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
      // Below the date, or above it if there isn't room
      const h = pop.offsetHeight;
      const below = r.bottom + 6;
      const top = below + h > window.innerHeight - 8 && r.top - h - 6 > 8 ? r.top - h - 6 : below;
      Object.assign(pop.style, { top: `${top}px`, left: `${left}px`, width: `${width}px`, visibility: "visible" });
    };
    place();

    const onPointer = (e) => {
      if (!popRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) close();
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        close();
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", place, { passive: true, capture: true });
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", place, { capture: true });
      window.removeEventListener("resize", place);
    };
  }, [open]);

  const icon = <img src="/v2/icons/calendar.svg" alt="" width={13} height={14} className="mt-[3px] shrink-0" />;
  if (!options?.length)
    return (
      <p className={`flex items-start gap-[6px] ${className}`}>
        {icon}
        <span>{children}</span>
      </p>
    );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${typeof children === "string" ? children : "Date"}: add to calendar`}
        onClick={() => setOpen((o) => !o)}
        className={`group flex items-start gap-[6px] text-left ${className}`}
      >
        {icon}
        <span className="underline decoration-[#b9b9b9] decoration-dashed underline-offset-[3px] group-hover:decoration-black">
          {children}
        </span>
      </button>
      {open &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            aria-label="Add to calendar"
            style={{ top: 0, left: 0, visibility: "hidden" }}
            className={`${arial} fixed z-[1100] flex flex-col gap-[10px] rounded-[10px] border border-[#e3e3e3] bg-white p-[12px] text-[12px] shadow-[0_4px_16px_rgba(0,0,0,0.12)]`}
          >
            <div className="flex items-center justify-between">
              <p className="uppercase">Add to calendar</p>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className="-my-[6px] -mr-[6px] flex size-[26px] items-center justify-center rounded-full hover:bg-[#f5f5f5]"
              >
                <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
                  <path d="M1 1l7 7M8 1L1 8" fill="none" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              </button>
            </div>
            {options.map((o) => (
              <div key={o.key} className="flex flex-col gap-[6px]">
                {o.label && <p className="text-[#6b6b6b]">{o.label}</p>}
                <div className="flex gap-[6px]">
                  <a
                    href={googleCalendarUrl(o)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="flex h-[30px] items-center rounded-[10px] bg-[#f5f5f5] px-[12px] hover:bg-[#ebebeb]"
                  >
                    Google
                  </a>
                  <a
                    href={o.icsHref}
                    onClick={() => setOpen(false)}
                    className="flex h-[30px] items-center rounded-[10px] bg-[#f5f5f5] px-[12px] hover:bg-[#ebebeb]"
                  >
                    Apple / Outlook
                  </a>
                </div>
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
