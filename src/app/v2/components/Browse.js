"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import DashedRule from "./DashedRule";
import ExhibitionItem from "./ExhibitionItem";
import EventItem from "./EventItem";
import LocationItem from "./LocationItem";
import FiltersPanel from "./FiltersPanel";
import CalendarPanel from "./CalendarPanel";
import { MapView, useIsDesktop } from "./MapFrame";
import { arial, TAB_FILTERS, FURTHER, DATE_PRESETS, inDateRange, isOpenToday, todayLA } from "../lib/format";

const TABS = [
  { key: "exhibitions", label: "EXHIBITIONS", href: "/v2", title: "v2 | Art Board" },
  { key: "events", label: "EVENTS", href: "/v2/events", title: "v2 Events" },
  { key: "locations", label: "LOCATIONS", href: "/v2/locations", title: "v2 Locations" },
];

// Per-tab accessors so one view can list exhibitions, events or venues
const KINDS = {
  exhibitions: {
    county: (i) => i.locationCounty,
    searchText: (i) => [i.Event, i.locationName],
    // Green only once the show has opened and the venue is open today
    point: (i) => i.locationGeolocation && { name: i.locationName, slug: i.locationSlug, open: i.StartDate <= todayLA() && isOpenToday(i.locationHours), ...i.locationGeolocation },
    empty: "No exhibitions match.",
    Item: ExhibitionItem,
    listGap: "gap-[10px]",
  },
  events: {
    county: (i) => i.locationCounty,
    searchText: (i) => [i.title, i.relatedShow, i.locationName],
    // Green only for an event happening today
    point: (i) => i.locationGeolocation && { name: i.locationName, slug: i.locationSlug, open: i.date === todayLA(), ...i.locationGeolocation },
    empty: "No events match.",
    Item: EventItem,
    listGap: "gap-[10px]",
  },
  locations: {
    county: (i) => i.county,
    searchText: (i) => [i.name, i.address],
    point: (i) => i.geolocation && { name: i.name, slug: i.slug, open: i.hasCurrentShows && isOpenToday(i.hours), inactive: !i.hasShows, ...i.geolocation },
    empty: "No locations match.",
    Item: LocationItem,
    listGap: "gap-[10px]",
  },
};

// data: { exhibitions, events, locations }. Every tab's list is already here, so a tab
// click only swaps the list: the URL changes with pushState (which Next's router picks
// up, so Back/Forward work). The map itself lives in the layout (see MapFrame).
export default function Browse({ initialTab, data }) {
  const pathname = usePathname();
  const tab = TABS.find((t) => t.href === pathname)?.key ?? initialTab;
  const items = data[tab];
  const kind = KINDS[tab];
  const [query, setQuery] = useState("");
  const [county, setCounty] = useState("");
  const [active, setActive] = useState([]); // exhibition filter keys
  const [panel, setPanel] = useState(null); // "filters" | "calendar" | null
  const [datePreset, setDatePreset] = useState("anytime");
  const [dateRange, setDateRange] = useState(null); // { from, to } as YYYY-MM-DD
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMap, setMobileMap] = useState(false);
  const [mapTarget, setMapTarget] = useState(null); // venue the map last flew to

  // Search, county and dates carry across tabs; the filter chips and open pane are per tab
  const [shownTab, setShownTab] = useState(tab);
  if (shownTab !== tab) {
    setShownTab(tab);
    setActive([]);
    setPanel(null);
    setMapTarget(null);
  }

  const isDesktop = useIsDesktop();
  const { listRef, stickyRef, navRef } = useHideOnScrollDown(isDesktop === false && !mobileMap);

  const counties = useMemo(
    () => [...new Set(items.map(kind.county).filter(Boolean))].sort(),
    [items, kind]
  );

  const hasDates = tab !== "locations";

  // Search and county apply to every tab; the calendar's counts are based on this set
  const searched = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((i) => {
      if (county && kind.county(i) !== county) return false;
      if (!term) return true;
      return kind.searchText(i).some((v) => v && v.toLowerCase().includes(term));
    });
  }, [items, kind, query, county]);

  // Plus the date range; the filters panel's counts are based on this set
  const base = useMemo(
    () => (hasDates && dateRange ? searched.filter((i) => inDateRange(tab, i, dateRange)) : searched),
    [searched, dateRange, hasDates, tab]
  );

  const visible = useMemo(() => {
    if (active.length === 0) return base;
    const tests = [...TAB_FILTERS[tab], FURTHER].filter((f) => active.includes(f.key));
    return base.filter((i) => tests.every((f) => f.test(i)));
  }, [base, active, tab]);

  // One map marker per venue
  const points = useMemo(() => {
    const byVenue = new Map();
    for (const i of visible) {
      const p = kind.point(i);
      if (!p?.name) continue;
      const v = byVenue.get(p.name) ?? { ...p, count: 0 };
      v.count += 1;
      v.open ||= p.open; // a venue is green if any of its listed shows is on view (or events on) today
      byVenue.set(p.name, v);
    }
    return [...byVenue.values()];
  }, [visible, kind]);

  const togglePanel = (name) => setPanel((p) => (p === name ? null : name));
  const setDate = (preset, range) => {
    setDatePreset(preset);
    setDateRange(range);
  };
  const dateLabel =
    datePreset === "anytime"
      ? null
      : datePreset === "custom"
        ? "CUSTOM DATES"
        : DATE_PRESETS.find((p) => p.key === datePreset)?.label.toUpperCase();
  const calendarProps = {
    open: panel === "calendar",
    onClick: () => togglePanel("calendar"),
    disabled: !hasDates,
    label: hasDates ? dateLabel : null,
  };

  const viewInMap = (point) => {
    setMapTarget({ ...point, at: Date.now() }); // `at` re-triggers the fly for the same venue
    if (!isDesktop) {
      setMobileMap(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const toggleFilter = (key) =>
    setActive((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  // Everything currently narrowing the list, shown as removable chips under the controls
  const chips = [
    query.trim() && { key: "query", label: `“${query.trim()}”`, remove: () => setQuery("") },
    county && { key: "county", label: county, remove: () => setCounty("") },
    hasDates &&
      datePreset !== "anytime" && {
        key: "date",
        label: datePreset === "custom" ? shortRange(dateRange) : DATE_PRESETS.find((p) => p.key === datePreset)?.label,
        remove: () => setDate("anytime", null),
      },
    ...(tab === "exhibitions" ? [FURTHER, ...TAB_FILTERS[tab]] : TAB_FILTERS[tab])
      .filter((f) => active.includes(f.key))
      .map((f) => ({ key: f.key, label: f.label, remove: () => toggleFilter(f.key), further: f.key === FURTHER.key })),
  ].filter(Boolean);

  const clearAll = () => {
    setQuery("");
    setCounty("");
    setActive([]);
    setDate("anytime", null);
  };

  const { Item } = kind;

  // County picker, drawn over the map's top-left corner
  const countyPicker = (
    <label className="absolute left-[9px] top-[9px] z-[1000]">
      <span className="sr-only">County</span>
      <select
        value={county}
        onChange={(e) => setCounty(e.target.value)}
        className={`${arial} h-[38px] w-[197px] cursor-pointer appearance-none rounded-[13px] bg-white px-[28px] text-center text-[12px] uppercase focus:outline-none`}
      >
        <option value="">SELECT A COUNTY</option>
        {counties.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      {county ? (
        // Sits over the select, so clicking it clears instead of opening the list
        <button
          type="button"
          onClick={() => setCounty("")}
          aria-label={`Clear ${county}`}
          className="absolute right-[6px] top-1/2 flex h-[26px] w-[26px] -translate-y-1/2 items-center justify-center rounded-full hover:bg-[#f5f5f5]"
        >
          <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
            <path d="M1 1l7 7M8 1L1 8" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </button>
      ) : (
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          aria-hidden="true"
          className="pointer-events-none absolute right-[14px] top-1/2 -translate-y-1/2"
        >
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      )}
    </label>
  );

  return (
      <div className="flex w-full min-w-0 flex-1 flex-col gap-[13px] lg:h-full">
        {/* Phones: this block sticks to the top of the screen. Scrolling down slides the nav rows
            away, leaving the active filters pinned; any scroll up brings them back. */}
        <div
          ref={stickyRef}
          style={{ transitionTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}
          className="sticky top-0 z-[1001] -mx-2 -mt-[12px] flex flex-col bg-white px-2 transition-transform duration-[450ms] will-change-transform lg:static lg:z-auto lg:mx-0 lg:mt-0 lg:px-0 lg:transition-none lg:will-change-auto"
        >
        <div ref={navRef} className="flex flex-col gap-[13px] pb-[13px] pt-[12px] lg:pt-0">
        {/* Tabs */}
        <nav className={`${arial} flex h-[30px] w-full items-center justify-between text-[16px] lg:justify-start lg:gap-[21px]`}>
          {TABS.map((t) => (
            <a
              key={t.key}
              href={t.href}
              onClick={(e) => {
                // Let modified clicks open a new tab/window as usual
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                if (t.key === tab) return;
                window.history.pushState(null, "", t.href);
                document.title = t.title;
              }}
              aria-current={t.key === tab ? "page" : undefined}
              className={t.key === tab ? "underline" : "hover:underline"}
            >
              {t.label}
            </a>
          ))}
        </nav>

        <DashedRule className="text-[#b9b9b9]" />

        {/* Desktop: search box, filters, calendar */}
        <div className="hidden items-center justify-between gap-[24px] lg:flex lg:pr-[13px]">
          <SearchBox query={query} setQuery={setQuery} />
          <FiltersButton open={panel === "filters"} onClick={() => togglePanel("filters")} />
          <CalendarButton {...calendarProps} />
        </div>

        {/* Mobile: filters, search, calendar, map/list toggle */}
        <div className="flex flex-col gap-[13px] lg:hidden">
          <div className="flex h-[30px] items-center justify-between">
            <div className={`${arial} flex items-center gap-[16px] text-[12px]`}>
              <FiltersButton open={panel === "filters"} onClick={() => togglePanel("filters")} />
              <button
                type="button"
                aria-expanded={mobileSearchOpen}
                onClick={() => setMobileSearchOpen((o) => !o)}
                className={`-mx-[8px] flex h-[25px] items-center gap-[2px] rounded-[26px] px-[8px] [@media(hover:hover)]:hover:bg-[#f5f5f5] ${mobileSearchOpen ? "bg-[#f5f5f5]" : ""}`}
              >
                SEARCH
                <img src="/v2/icons/search-round.svg" alt="" width={14} height={14} />
              </button>
              <CalendarButton {...calendarProps} />
            </div>
            <button
              type="button"
              onClick={() => setMobileMap((m) => !m)}
              className={`${arial} h-[30px] w-[94px] rounded-[16px] bg-[#f5f5f5] text-[12px]`}
            >
              {mobileMap ? "List View" : "Map View"}
            </button>
          </div>
          {mobileSearchOpen && <SearchBox query={query} setQuery={setQuery} autoFocus />}
        </div>
        </div>

        {chips.length > 0 && !panel && (
          <div className="flex flex-col gap-[13px] pb-[13px]">
            <DashedRule className="text-[#e3e3e3]" />
            <ActiveChips chips={chips} onClear={clearAll} count={visible.length} tab={tab} />
          </div>
        )}

        <DashedRule className="text-[#b9b9b9]" />
        </div>

        {/* Desktop: the layout's map. Phones: inline here, when toggled to Map View. */}
        <MapView
          points={points}
          county={county}
          target={mapTarget}
          defaultLabel={{ exhibitions: "Exhibition", events: "Event", locations: "Location" }[tab]}
          mobile={mobileMap}
          className="mb-6 min-h-[400px] flex-1"
        >
          {countyPicker}
        </MapView>

        <div ref={listRef} className={`${mobileMap ? "hidden lg:flex" : "flex"} min-h-0 flex-1 flex-col lg:overflow-y-auto lg:pr-[13px]`}>
          {panel === "calendar" && hasDates ? (
            <PaneShell
              label="Close calendar"
              count={visible.length}
              onClose={() => setPanel(null)}
              onReset={datePreset !== "anytime" ? () => setDate("anytime", null) : null}
            >
              <CalendarPanel tab={tab} base={searched} preset={datePreset} range={dateRange} setDate={setDate} />
            </PaneShell>
          ) : panel === "filters" ? (
            <PaneShell
              label="Close filters"
              count={visible.length}
              onClose={() => setPanel(null)}
              onReset={
                county || active.length
                  ? () => {
                      setCounty("");
                      setActive([]);
                    }
                  : null
              }
            >
              <FiltersPanel
                tab={tab}
                base={base}
                counties={counties}
                county={county}
                setCounty={setCounty}
                active={active}
                toggle={toggleFilter}
              />
            </PaneShell>
          ) : (
            <ul className={`flex flex-col ${kind.listGap} pb-6`}>
              {visible.map((item) => {
                const point = kind.point(item);
                return (
                  // Desktop skips rendering off-screen cards. Not on phones: there cards are much
                  // taller than the placeholder size, and a fast fling outruns the lazy render,
                  // so cards flashed blank and the list jumped as they grew into place.
                  <li key={item._id} className="lg:[content-visibility:auto] lg:[contain-intrinsic-size:auto_176px]">
                    <Item item={item} onViewInMap={point?.lat != null ? () => viewInMap(point) : undefined} />
                  </li>
                );
              })}
              {visible.length === 0 && <li className={`${arial} text-[16px]`}>{kind.empty}</li>}
            </ul>
          )}
        </div>
      </div>
  );
}

// Phones only: hides the nav rows while scrolling down once the first card has reached
// the top of the screen, and shows them again on any scroll up. Direction comes from the
// finger (or wheel), not from scrollY: on phones scrollY also moves on its own (scroll
// anchoring as list items above render, the browser toolbar resizing), which would read
// as scrolling down and hide the rows again mid-way through a scroll up.
function useHideOnScrollDown(enabled) {
  const listRef = useRef(null); // the cards (or open pane) under the sticky block
  const stickyRef = useRef(null);
  const navRef = useRef(null);

  // The slide is set on the element directly rather than through state, so showing or
  // hiding doesn't re-render the whole list mid-scroll (that made the animation stutter)
  useEffect(() => {
    const block = stickyRef.current;
    if (!enabled) {
      block.style.transform = "";
      return;
    }
    const nav = navRef.current;
    let hidden = false;
    const apply = () => {
      block.style.transform = hidden ? `translate3d(0, -${nav.offsetHeight}px, 0)` : "";
    };
    const setNavHidden = (h) => {
      if (h === hidden) return;
      hidden = h;
      apply();
    };
    const ro = new ResizeObserver(() => hidden && apply());
    ro.observe(nav);

    // Only hide once the first card has scrolled up to the top of the screen
    const pastFirstCard = () => listRef.current.getBoundingClientRect().top <= 0;
    // dy > 0: the page moves down (content scrolls up)
    const move = (dy) => {
      if (dy < 0) setNavHidden(false);
      else if (dy > 0 && !hidden && pastFirstCard()) setNavHidden(true); // reads layout, so only when it matters
    };

    let touchY = null;
    const onTouchStart = (e) => (touchY = e.touches[0].clientY);
    const onTouchMove = (e) => {
      const y = e.touches[0].clientY;
      if (touchY == null || Math.abs(y - touchY) < 4) return;
      move(touchY - y);
      touchY = y;
    };
    const onWheel = (e) => move(e.deltaY);
    // Back above the first card (momentum, keyboard, scrollTo): always show
    const onScroll = () => {
      if (hidden && !pastFirstCard()) setNavHidden(false);
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      block.style.transform = "";
    };
  }, [enabled]);

  return { listRef, stickyRef, navRef };
}

function shortRange(range) {
  if (!range) return "";
  const fmt = (d, year) =>
    new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", ...(year && { year: "numeric" }) });
  return range.from === range.to ? fmt(range.from, true) : `${fmt(range.from)} – ${fmt(range.to, true)}`;
}

// Row of the filters in effect, each removable, with a clear-all at the far right
const NOUNS = {
  exhibitions: ["exhibition", "exhibitions"],
  events: ["event", "events"],
  locations: ["location", "locations"],
};

function ActiveChips({ chips, onClear, count, tab }) {
  const [one, many] = NOUNS[tab];
  return (
    <div className="flex items-start gap-[12px] lg:pr-[13px]">
      <p className={`${arial} flex h-[30px] shrink-0 items-center text-[12px] uppercase`} aria-live="polite">
        {count} {count === 1 ? one : many}
      </p>
      <ul className="flex min-w-0 flex-1 flex-wrap gap-[6px]" aria-label="Active filters">
        {chips.map((c) => (
          <li key={c.key}>
            <button
              type="button"
              onClick={c.remove}
              aria-label={`Remove ${c.label}`}
              className={`${arial} flex h-[30px] items-center gap-[6px] rounded-[16px] px-[12px] text-[12px] ${c.further ? "bg-[#edcf25]" : "bg-[#f5f5f5]"}`}
            >
              {c.label}
              <svg width="8" height="8" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onClear} className={`${arial} h-[30px] shrink-0 text-[12px] underline`}>
        CLEAR ALL
      </button>
    </div>
  );
}

// Frame for the FILTERS and CALENDAR panes: an X to close, a clear button for this pane's
// choices, and a button to go back to the list. Choices apply as they're made, so the
// X and View Listings both just close the pane. onReset is null when there's nothing to clear.
function PaneShell({ label, count, onClose, onReset, children }) {
  return (
    <div className="relative flex flex-col pb-6">
      <button
        type="button"
        aria-label={label}
        onClick={onClose}
        className="absolute right-0 top-0 z-10 flex h-[25px] w-[25px] items-center justify-center rounded-full hover:bg-[#f5f5f5]"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>
      {children}
      <div className="flex gap-[10px]">
        <button
          type="button"
          onClick={onReset ?? undefined}
          disabled={!onReset}
          className={`${arial} h-[43px] flex-1 rounded-[13px] border border-black text-[12px] uppercase disabled:cursor-not-allowed disabled:opacity-40`}
        >
          Clear Filters
        </button>
        <button
          type="button"
          onClick={onClose}
          className={`${arial} h-[43px] flex-1 rounded-[13px] bg-black text-[12px] uppercase text-white hover:bg-[#333]`}
        >
          View Listings ({count})
        </button>
      </div>
    </div>
  );
}

function SearchBox({ query, setQuery, autoFocus }) {
  return (
    <label className="relative flex h-[30px] w-full items-center rounded-[13px] border border-black lg:min-w-0 lg:flex-1">
      <img src="/v2/icons/search.svg" alt="" width={13} height={14} className="absolute left-[9px]" />
      <span className="sr-only">Search</span>
      <input
        type="search"
        value={query}
        autoFocus={autoFocus}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="SEARCH"
        className={`${arial} h-full w-full rounded-[13px] bg-transparent pl-[26px] pr-3 text-[12px] placeholder:text-black focus:outline-none`}
      />
    </label>
  );
}

function FiltersButton({ open, onClick }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onClick}
      className={`${arial} -mx-[8px] flex h-[25px] shrink-0 items-center gap-[5px] rounded-[26px] px-[8px] text-[12px] [@media(hover:hover)]:hover:bg-[#f5f5f5] ${open ? "bg-[#f5f5f5]" : ""}`}
    >
      FILTERS
      <img src="/v2/icons/filters.svg" alt="" width={15} height={12} />
    </button>
  );
}

// Opens the date range pane. Venues have no dates, so it's disabled on Locations.
function CalendarButton({ open, onClick, disabled, label }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onClick}
      disabled={disabled}
      className={`${arial} -mx-[8px] flex h-[25px] shrink-0 items-center gap-[9px] rounded-[26px] px-[8px] text-[12px] disabled:cursor-not-allowed disabled:opacity-40 [@media(hover:hover)]:enabled:hover:bg-[#f5f5f5] ${open ? "bg-[#f5f5f5]" : ""}`}
    >
      {/* The phone row has no room for the range name, so it just underlines CALENDAR */}
      {label ? (
        <>
          <span className="underline lg:hidden">CALENDAR</span>
          <span className="hidden underline lg:inline">{label}</span>
        </>
      ) : (
        "CALENDAR"
      )}
      <img src="/v2/icons/calendar.svg" alt="" width={15} height={17} />
    </button>
  );
}
