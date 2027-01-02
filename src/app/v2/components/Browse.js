"use client";

import { memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import DashedRule from "./DashedRule";
import ExhibitionItem from "./ExhibitionItem";
import EventItem from "./EventItem";
import LocationItem from "./LocationItem";
import FiltersPanel from "./FiltersPanel";
import CalendarPanel from "./CalendarPanel";
import SectionShape from "./SectionShape";
import { STAR_PATH } from "./ItemActions";
import { MapView, useIsDesktop } from "./MapFrame";
import { useStarredIds } from "../lib/stars";
import { peekReturnView, rememberUrl, rememberView, startView } from "../lib/returnView";
import { haversineDistance } from "@/utils/distance";
import { PAGES } from "../lib/seo";
import { arial, dayHeading, filtersFor, FEATURED_FILTERS, SECTION_COLORS, DATE_PRESETS, inDateRange, isOpenToday, todayLA } from "../lib/format";

const TABS = [
  // title: the browser tab's title after switching tabs, the same as the page's own
  { key: "exhibitions", label: "EXHIBITIONS", href: "/v2", title: PAGES.exhibitions.title, heading: "Bay Area art exhibitions" },
  { key: "events", label: "EVENTS", href: "/v2/events", title: PAGES.events.title, heading: "Bay Area art events" },
  { key: "locations", label: "LOCATIONS", href: "/v2/locations", title: PAGES.locations.title, heading: "Bay Area art venues" },
];

// Per-tab accessors so one view can list exhibitions, events or venues
const KINDS = {
  exhibitions: {
    geo: (i) => i.locationGeolocation,
    county: (i) => i.locationCounty,
    searchText: (i) => [i.Event, i.locationName],
    // Solid (open) only once the show has opened and the venue is open today
    point: (i) => i.locationGeolocation && { name: i.locationName, slug: i.locationSlug, open: i.StartDate <= todayLA() && isOpenToday(i.locationHours), ...i.locationGeolocation },
    empty: "No exhibitions match.",
    noStars: "No starred exhibitions yet. Click the star on an exhibition to add it.",
    Item: ExhibitionItem,
    listGap: "gap-[10px]",
  },
  events: {
    geo: (i) => i.locationGeolocation,
    county: (i) => i.locationCounty,
    // The note without its links' addresses, which would match all sorts of words
    searchText: (i) => [i.title, i.relatedShow, i.locationName, i.note?.replace(/\]\([^)]*\)/g, "]")],
    // Solid (open) only for an event happening today
    point: (i) => i.locationGeolocation && { name: i.locationName, slug: i.locationSlug, open: i.date === todayLA(), ...i.locationGeolocation },
    empty: "No events match.",
    noStars: "No starred events yet. Click the star on an event to add it.",
    Item: EventItem,
    day: (i) => i.date, // a heading above each day's events (they come in date order)
    listGap: "gap-[10px]",
  },
  locations: {
    geo: (i) => i.geolocation,
    county: (i) => i.county,
    searchText: (i) => [i.name, i.address],
    point: (i) => i.geolocation && { name: i.name, slug: i.slug, open: i.hasCurrentShows && isOpenToday(i.hours), inactive: !i.hasShows, ...i.geolocation },
    empty: "No locations match.",
    noStars: "No starred locations yet. Click the star on a location to add it.",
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
  // Coming Back from a show or venue page: open as it was left (see lib/returnView). The
  // filters are then read from the URL here, not after the first render as on a page load,
  // so the map doesn't take them for a change and move to fit the results.
  const [restored] = useState(peekReturnView);
  const [start] = useState(() => (restored ? readFilterParams(window.location.search, tab) : null));
  const [query, setQuery] = useState(start?.query ?? "");
  const [county, setCounty] = useState(start?.county ?? "");
  const near = useNearMe(restored?.near, () => setCounty(""));
  // One or the other: picking a county turns Near Me off, and Near Me clears the county
  const chooseCounty = (c) => {
    setCounty(c);
    if (c) near.clear();
  };
  // Filter keys chosen on any tab. `active` is the ones this tab has, so a filter two tabs
  // share stays on when you switch, and one they don't is back when you return.
  const [chosen, setChosen] = useState(start?.active ?? []);
  const active = useMemo(() => {
    const keys = filterKeysFor(tab);
    return chosen.filter((k) => keys.includes(k));
  }, [chosen, tab]);
  const [panel, setPanel] = useState(null); // "filters" | "calendar" | null
  const [datePreset, setDatePreset] = useState(start?.datePreset ?? "anytime");
  const [dateRange, setDateRange] = useState(start?.dateRange ?? null); // { from, to } as YYYY-MM-DD
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMap, setMobileMap] = useState(restored?.mobileMap ?? false);
  const [mapTarget, setMapTarget] = useState(restored?.target ?? null); // venue the map last flew to
  const [camera, setCamera] = useState(restored?.camera ?? null); // where to reopen the map

  // Search, county, dates and filters carry across tabs; the open pane is per tab
  const [shownTab, setShownTab] = useState(tab);
  if (shownTab !== tab) {
    setShownTab(tab);
    setPanel(null);
    setMapTarget(null);
    setCamera(null);
  }

  // Keep the view remembered as it changes (the map adds its own position)
  useEffect(() => {
    startView(restored);
  }, [restored]);
  useEffect(() => {
    rememberView({ mobileMap, target: mapTarget, near: { at: near.at, radius: near.radius } });
  }, [mobileMap, mapTarget, near.at, near.radius]);

  // Filter state lives in the query string too, so any view can be shared or bookmarked.
  // Read once on load (before paint, so there's no flash of the unfiltered list), then
  // mirrored back with replaceState as things change.
  const urlLoaded = useRef(false);
  useLayoutEffect(() => {
    const s = readFilterParams(window.location.search, tab);
    if (s.query) setQuery(s.query);
    if (s.county) setCounty(s.county);
    if (s.active.length) setChosen(s.active);
    if (s.datePreset !== "anytime") {
      setDatePreset(s.datePreset);
      setDateRange(s.dateRange);
    }
    urlLoaded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!urlLoaded.current) return;
    // Debounced: typing in search would otherwise replace the URL on every keystroke
    const t = setTimeout(() => {
      const search = writeFilterParams({ query, county, active, datePreset, dateRange, hasDates: tab !== "locations" });
      const url = window.location.pathname + search + window.location.hash;
      if (url !== window.location.pathname + window.location.search + window.location.hash) {
        window.history.replaceState(window.history.state, "", url);
      }
      rememberUrl();
    }, 250);
    return () => clearTimeout(t);
  }, [query, county, active, datePreset, dateRange, tab]);

  const isDesktop = useIsDesktop();
  const { listRef, stickyRef, navRef } = useHideOnScrollDown(isDesktop === false && !mobileMap);
  const countyRef = useRef(null);

  const counties = useMemo(
    () => [...new Set(items.map(kind.county).filter(Boolean))].sort(),
    [items, kind]
  );

  const hasDates = tab !== "locations";

  // The box shows each keystroke at once; the list catches up in the background (React
  // drops in-between results while typing continues). Redrawing hundreds of cards on
  // every keystroke made typing lag.
  const searchQuery = useDeferredValue(query);

  const nearRadius = useDeferredValue(near.radius); // like search, for dragging the slider

  // Search, county and Near Me apply to every tab; the calendar's counts are based on this set
  const searched = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return items.filter((i) => {
      if (county && kind.county(i) !== county) return false;
      if (near.at) {
        const g = kind.geo(i);
        if (g?.lat == null || haversineDistance(near.at.lat, near.at.lng, g.lat, g.lng) > nearRadius) return false;
      }
      if (!term) return true;
      return kind.searchText(i).some((v) => v && v.toLowerCase().includes(term));
    });
  }, [items, kind, searchQuery, county, near.at, nearRadius]);

  // Plus the date range; the filters panel's counts are based on this set
  const base = useMemo(
    () => (hasDates && dateRange ? searched.filter((i) => inDateRange(tab, i, dateRange)) : searched),
    [searched, dateRange, hasDates, tab]
  );

  // Stars matter only while the Starred filter is on or its count is showing, so starring
  // something otherwise doesn't re-filter the list or redraw the map
  const starred = useStarredIds(active.includes("starred") || panel === "filters");
  const filterCtx = useMemo(() => ({ starred }), [starred]);

  const visible = useMemo(() => {
    if (active.length === 0) return base;
    const tests = filtersFor(tab).filter((f) => active.includes(f.key));
    return base.filter((i) => tests.every((f) => f.test(i, filterCtx)));
  }, [base, active, tab, filterCtx]);

  // One map marker per venue
  const points = useMemo(() => {
    const byVenue = new Map();
    for (const i of visible) {
      const p = kind.point(i);
      if (!p?.name) continue;
      const v = byVenue.get(p.name) ?? { ...p };
      v.open ||= p.open; // a venue is solid (open) if any of its listed shows is on view (or events on) today
      byVenue.set(p.name, v);
    }
    return [...byVenue.values()];
  }, [visible, kind]);

  // Everything narrowing the list, as one string ("" for nothing). The map moves to fit
  // the results whenever it changes, and forgets the last "View in Map" venue, which may
  // not be among them.
  const narrowed = [searchQuery.trim(), county, near.at && [near.at, nearRadius], hasDates && dateRange, active.length > 0 && active];
  const fitKey = narrowed.some(Boolean) ? JSON.stringify([tab, ...narrowed]) : "";
  const [shownFit, setShownFit] = useState(fitKey);
  if (shownFit !== fitKey) {
    setShownFit(fitKey);
    setMapTarget(null);
    setCamera(null);
  }

  // Phones: the search box and the panes take turns, so opening one closes the other. A
  // search already applied stays on (it has its own chip).
  const togglePanel = (name) => {
    setMobileSearchOpen(false);
    setPanel((p) => (p === name ? null : name));
  };
  const setDate = (preset, range) => {
    setDatePreset(preset);
    setDateRange(range);
  };
  const calendarProps = {
    open: panel === "calendar",
    onClick: () => togglePanel("calendar"),
  };

  // Stable, so the memoized list below doesn't redraw for it. isDesktop is read through a
  // ref: it starts null and is set just after hydration, and as a dependency that change
  // re-rendered every card in the list right after the page loaded.
  const isDesktopRef = useRef(isDesktop);
  isDesktopRef.current = isDesktop;
  const viewInMap = useCallback((point) => {
    setCamera(null);
    setMapTarget({ ...point, at: Date.now() }); // `at` re-triggers the fly for the same venue
    if (!isDesktopRef.current) {
      setMobileMap(true);
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    }
  }, []);

  const toggleFilter = (key) =>
    setChosen((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  // Everything currently narrowing the list, shown as removable chips under the controls
  const chips = [
    query.trim() && { key: "query", label: `“${query.trim()}”`, remove: () => setQuery("") },
    county && { key: "county", label: county, remove: () => setCounty("") },
    near.at && { key: "near", label: `Within ${near.radius} mi`, remove: near.clear },
    hasDates &&
      datePreset !== "anytime" && {
        key: "date",
        label: datePreset === "custom" ? shortRange(dateRange) : DATE_PRESETS.find((p) => p.key === datePreset)?.label,
        remove: () => setDate("anytime", null),
      },
    ...filtersFor(tab)
      .filter((f) => active.includes(f.key))
      .map((f) => ({ key: f.key, label: f.label, remove: () => toggleFilter(f.key), featured: FEATURED_FILTERS.includes(f) })),
  ].filter(Boolean);

  const clearAll = () => {
    setQuery("");
    setCounty("");
    near.clear();
    setChosen([]);
    setDate("anytime", null);
  };

  // County picker, drawn over the map's top-left corner. Desktop only: phones pick a
  // county in the Filters panel.
  const countyPicker = (
    <label className="absolute left-[9px] top-[9px] z-[1000] hidden lg:block">
      <span className="sr-only">County</span>
      <select
        ref={countyRef}
        value={county}
        onChange={(e) => chooseCounty(e.target.value)}
        className={`${arial} h-[38px] w-[197px] cursor-pointer appearance-none rounded-[10px] bg-white px-[28px] text-center text-[12px] uppercase`}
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
        {/* Here rather than in each page, so it changes with the tab (tab clicks don't load a new page) */}
        <h1 className="sr-only">{TABS.find((t) => t.key === tab).heading}</h1>
        {/* Says the new count when search or a filter changes the list. Always in the page:
            a live region only announces changes made after it appears. */}
        <p role="status" className="sr-only">
          {visible.length} {NOUNS[tab][visible.length === 1 ? 0 : 1]}
        </p>
        {/* Phones: this block sticks to the top of the screen. Scrolling down slides the nav rows
            away, leaving the active filters pinned; any scroll up brings them back. */}
        <div
          ref={stickyRef}
          style={{ transitionTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}
          className="group sticky top-0 z-[1001] -mx-2 -mt-[12px] flex flex-col bg-white px-2 transition-transform duration-[450ms] will-change-transform motion-reduce:transition-none lg:static lg:z-auto lg:mx-0 lg:mt-0 lg:px-0 lg:transition-none lg:will-change-auto"
        >
        <div ref={navRef} className="flex flex-col gap-[13px] pb-[13px] pt-[12px] lg:pt-0">
        {/* Tabs. The active one's shape is filled in its section's colour, like its map dots. */}
        <nav className={`${arial} flex h-[30px] w-full items-center justify-between gap-[12px] text-[14px] min-[360px]:text-[16px] lg:justify-start lg:gap-[21px]`}>
          {TABS.map((t) => {
            // Search, county and dates carry across tabs, so their links keep them
            const href = t.href + writeFilterParams({ query, county, active: [], datePreset, dateRange, hasDates: t.key !== "locations" });
            return (
            <a
              key={t.key}
              href={href}
              onClick={(e) => {
                // Let modified clicks open a new tab/window as usual
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                if (t.key === tab) return;
                window.history.pushState(null, "", href);
                document.title = t.title;
              }}
              aria-current={t.key === tab ? "page" : undefined}
              className={`flex h-[30px] items-center gap-[5px] ${t.key === tab ? "" : "hover:underline"}`}
            >
              <SectionShape section={t.key} color={t.key === tab ? undefined : "#D4D4D4"} />
              {t.label}
            </a>
            );
          })}
        </nav>

        {/* The filter bar, in the pale version of the section's colour (its closed-today map
            dots). On phones the negative margins take it to the screen's edges. */}
        <div style={{ backgroundColor: SECTION_COLORS[tab].bar, "--section": SECTION_COLORS[tab].open }} className="relative -mx-2 -mb-[13px] px-2 py-[13px] lg:mx-0 lg:px-[13px]">
        {/* Desktop: search box, filters, calendar, starred */}
        <div className="relative hidden items-center justify-between gap-[24px] lg:flex">
          <SearchBox query={query} setQuery={setQuery} />
          <FiltersButton open={panel === "filters"} onClick={() => togglePanel("filters")} />
          {hasDates && <CalendarButton {...calendarProps} />}
          <StarredButton
            on={active.includes("starred")}
            onClick={() => {
              setPanel(null); // so the list it changes is showing
              toggleFilter("starred");
            }}
          />
          {/* The county picker sits over the map, which comes after the whole list in Tab
              order. Shown only when tabbed to, this goes straight to it. */}
          <button
            type="button"
            onClick={() => countyRef.current?.focus()}
            className={`${arial} sr-only focus:not-sr-only focus:absolute focus:right-[13px] focus:top-full focus:z-10 focus:mt-[4px] focus:rounded-[10px] focus:bg-black focus:px-[12px] focus:py-[8px] focus:text-[12px] focus:text-white`}
          >
            SKIP TO COUNTY MAP
          </button>
        </div>

        {/* Mobile: filters, search, calendar, list/map toggle */}
        <div className="lg:hidden">
          <div className="flex h-[30px] items-center justify-between">
            <div className={`${arial} flex items-center gap-[10px] text-[11px] min-[360px]:gap-[16px] min-[360px]:text-[12px]`}>
              <FiltersButton open={panel === "filters"} onClick={() => togglePanel("filters")} />
              <button
                type="button"
                aria-expanded={mobileSearchOpen}
                onClick={() => {
                  setPanel(null);
                  setMobileSearchOpen((o) => !o);
                }}
                className={barButton(mobileSearchOpen)}
              >
                SEARCH
                <img src="/v2/icons/search-round.svg" alt="" width={14} height={14} />
              </button>
              {hasDates && <CalendarButton {...calendarProps} />}
            </div>
            <ViewToggle
              map={mobileMap}
              color={SECTION_COLORS[tab].open}
              setMap={(m) => {
                setPanel(null);
                setCamera(null);
                setMobileMap(m);
              }}
            />
          </div>
          {/* Drops down over the page rather than pushing it, so nothing below shifts when
              it opens. Hidden while scrolling has slid the bar away. */}
          {mobileSearchOpen && (
            <div style={{ backgroundColor: SECTION_COLORS[tab].bar }} className="absolute inset-x-0 top-full z-10 px-2 pb-[13px] group-data-[nav-hidden]:hidden">
              <SearchBox query={query} setQuery={setQuery} focusOnOpen onSubmitOnly onDone={() => setMobileSearchOpen(false)} />
            </div>
          )}
        </div>
        </div>
        </div>

        {chips.length > 0 && !panel && (
          <div className="flex flex-col gap-[13px] pt-[13px]">
            <ActiveChips chips={chips} onClear={clearAll} count={visible.length} tab={tab} />
            <DashedRule />
          </div>
        )}
        </div>

        {/* Desktop: the layout's map. Phones: inline here, when toggled to Map View;
            an open panel takes the map's place, and closing it brings the map back. */}
        <MapView
          points={points}
          fitKey={fitKey}
          target={mapTarget}
          camera={camera}
          me={near.at}
          remember
          defaultLabel={{ exhibitions: "Exhibition", events: "Event", locations: "Location" }[tab]}
          mobile={mobileMap && !panel}
          className="mb-6 min-h-[400px] flex-1"
        >
          {countyPicker}
        </MapView>

        <div ref={listRef} className={`${mobileMap && !panel ? "hidden lg:flex" : "flex"} relative min-h-0 flex-1 flex-col lg:overflow-y-auto lg:pr-[13px]`}>
          {panel === "calendar" && hasDates ? (
            <PaneShell
              label="Close calendar"
              count={visible.length}
              toMap={mobileMap && isDesktop === false}
              onClose={() => setPanel(null)}
              onReset={datePreset !== "anytime" ? () => setDate("anytime", null) : null}
            >
              <CalendarPanel tab={tab} base={searched} preset={datePreset} range={dateRange} setDate={setDate} />
            </PaneShell>
          ) : panel === "filters" ? (
            <PaneShell
              label="Close filters"
              count={visible.length}
              toMap={mobileMap && isDesktop === false}
              onClose={() => setPanel(null)}
              onReset={
                county || near.at || active.length
                  ? () => {
                      setCounty("");
                      near.clear();
                      setChosen([]);
                    }
                  : null
              }
            >
              <FiltersPanel
                tab={tab}
                base={base}
                counties={counties}
                county={county}
                setCounty={chooseCounty}
                near={near}
                active={active}
                toggle={toggleFilter}
                ctx={filterCtx}
              />
            </PaneShell>
          ) : (
            <ItemList
              items={visible}
              kind={kind}
              viewInMap={viewInMap}
              empty={active.includes("starred") && !items.some((i) => starred.has(i._id)) ? kind.noStars : kind.empty}
            />
          )}
        </div>
      </div>
  );
}

// "Near Me": this device's position, and how far around it to list (miles). The position
// stays in the page: it isn't put in the URL or sent anywhere, and a reload forgets it.
// `initial` restores it on Back. status: null, "locating", or an error to show.
function useNearMe(initial, onFound) {
  const [at, setAt] = useState(initial?.at ?? null); // { lat, lng }
  const [radius, setRadius] = useState(initial?.radius ?? 10);
  const [status, setStatus] = useState(null);
  const request = useRef(0); // so an answer that arrives after it's been turned off is ignored

  const clear = () => {
    request.current++;
    setAt(null);
    setStatus(null);
  };
  const locate = () => {
    const id = ++request.current;
    const fail = (e) => {
      if (id === request.current) setStatus(e?.code === 1 ? "Location access is blocked. Allow it in your browser, then try again." : "Couldn’t find your location. Try again.");
    };
    if (!navigator.geolocation) return fail();
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id !== request.current) return;
        setAt({ lat: coords.latitude, lng: coords.longitude });
        setStatus(null);
        onFound();
      },
      fail,
      { timeout: 15000, maximumAge: 60000 }
    );
  };
  return { at, radius, setRadius, status, locate, clear };
}

// The cards. Memoized so a render that doesn't change the list (each keystroke before the
// deferred search catches up) skips redrawing them, and each row is memoized too, so when
// the list narrows or grows only the cards added or removed are drawn.
const ItemList = memo(function ItemList({ items, kind, viewInMap, empty }) {
  const row = (item, i) => (
    <ItemRow key={item._id} item={item} kind={kind} viewInMap={viewInMap} first={i < EAGER ? (i === 0 ? "lcp" : "eager") : undefined} />
  );
  if (kind.day && items.length > 0) {
    const days = new Map(); // date -> its rows
    items.forEach((item, i) => {
      const date = kind.day(item);
      if (!days.has(date)) days.set(date, []);
      days.get(date).push(row(item, i));
    });
    return (
      <div className="flex flex-col gap-[24px] pb-6">
        {[...days].map(([date, rows]) => (
          <section key={date} className="flex flex-col gap-[10px]">
            <h2 className={`${arial} text-[20px] leading-[1.2]`}>{dayHeading(date)}</h2>
            <ul className={`flex flex-col ${kind.listGap}`}>{rows}</ul>
          </section>
        ))}
      </div>
    );
  }
  return (
    <ul className={`flex flex-col ${kind.listGap} pb-6`}>
      {items.map(row)}
      {items.length === 0 && <li className={`${arial} text-[16px]`}>{empty}</li>}
    </ul>
  );
});

// The first few cards are on screen when the page opens, and the first one's image is
// usually the largest thing painted (LCP), so their images load right away instead of
// lazily; the first at high priority.
const EAGER = 4;

const ItemRow = memo(function ItemRow({ item, kind, viewInMap, first }) {
  const { Item } = kind;
  const point = kind.point(item);
  return (
    // Desktop skips rendering off-screen cards. Not on phones: there cards are much
    // taller than the placeholder size, and a fast fling outruns the lazy render,
    // so cards flashed blank and the list jumped as they grew into place.
    <li className="lg:[content-visibility:auto] lg:[contain-intrinsic-size:auto_176px]">
      <Item item={item} first={first} headingLevel={kind.day ? 3 : 2} onViewInMap={point?.lat != null ? () => viewInMap(point) : undefined} />
    </li>
  );
});

// Query string <-> filter state. Presets are stored by name (so "next7" stays relative to
// the day the link is opened); a custom range is stored as from/to dates.
//   ?q=search&county=Alameda&dates=next7&filters=onViewToday,endingSoon
//   ?dates=2027-01-01..2027-01-31
const YMD = /^\d{4}-\d{2}-\d{2}$/;
function filterKeysFor(tab) {
  return filtersFor(tab).map((f) => f.key);
}
function readFilterParams(search, tab) {
  const p = new URLSearchParams(search);
  const keys = filterKeysFor(tab);
  const active = (p.get("filters") ?? "").split(",").filter((k) => keys.includes(k));
  let datePreset = "anytime";
  let dateRange = null;
  const dates = p.get("dates");
  if (tab !== "locations" && dates) {
    const [from, to = from] = dates.split("..");
    const preset = DATE_PRESETS.find((d) => d.key === dates);
    if (preset) {
      datePreset = preset.key;
      dateRange = preset.range();
    } else if (YMD.test(from) && YMD.test(to)) {
      datePreset = "custom";
      dateRange = from <= to ? { from, to } : { from: to, to: from };
    }
  }
  return { query: p.get("q") ?? "", county: p.get("county") ?? "", active, datePreset, dateRange };
}
function writeFilterParams({ query, county, active, datePreset, dateRange, hasDates }) {
  const p = new URLSearchParams();
  if (query.trim()) p.set("q", query.trim());
  if (county) p.set("county", county);
  if (hasDates && datePreset === "custom" && dateRange) {
    p.set("dates", dateRange.from === dateRange.to ? dateRange.from : `${dateRange.from}..${dateRange.to}`);
  } else if (hasDates && datePreset !== "anytime") p.set("dates", datePreset);
  if (active.length) p.set("filters", active.join(","));
  const s = p.toString().replace(/%2C/g, ",");
  return s ? `?${s}` : "";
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
      block.toggleAttribute("data-nav-hidden", hidden);
      block.style.transform = hidden ? `translate3d(0, -${nav.offsetHeight}px, 0)` : "";
    };
    const setNavHidden = (h) => {
      if (h === hidden) return;
      hidden = h;
      apply();
    };
    // Keep focused items clear of the sticky block: the browser scrolls a newly focused
    // element below this much of the top of the screen (WCAG 2.4.11)
    const root = document.documentElement;
    const pad = () => (root.style.scrollPaddingTop = `${block.offsetHeight}px`);
    pad();
    const ro = new ResizeObserver(() => {
      if (hidden) apply();
      pad();
    });
    ro.observe(nav);
    ro.observe(block);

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
      block.removeAttribute("data-nav-hidden");
      root.style.scrollPaddingTop = "";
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

// The filter bar's buttons: outlined in the section's colour (--section, set on the bar) when
// on or hovered. The border is always there, clear, so nothing moves when it shows. Tighter on
// phones, to keep the outline off the screen's edge and the next button.
const barButton = (on) =>
  `-mx-[5px] flex h-[25px] shrink-0 items-center gap-[5px] rounded-[10px] border px-[4px] lg:-mx-[8px] lg:px-[7px] [@media(hover:hover)]:hover:border-[var(--section)] ${on ? "border-[var(--section)]" : "border-transparent"}`;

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
      <p className={`${arial} flex h-[30px] shrink-0 items-center text-[12px] uppercase`}>
        {count} {count === 1 ? one : many}
      </p>
      <ul className="flex min-w-0 flex-1 flex-wrap gap-[6px]" aria-label="Active filters">
        {chips.map((c) => (
          <li key={c.key}>
            <button
              type="button"
              onClick={c.remove}
              aria-label={`Remove ${c.label}`}
              className={`${arial} flex h-[30px] items-center gap-[6px] rounded-[10px] px-[12px] text-[12px] ${c.featured ? "bg-[#edcf25]" : "bg-[#f5f5f5]"}`}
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
// X and View Listings both just close the pane (toMap: back to the phone map it was opened
// from, so the button says View Map). onReset is null when there's nothing to clear.
function PaneShell({ label, count, toMap, onClose, onReset, children }) {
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
          className={`${arial} h-[43px] flex-1 rounded-[10px] border border-black text-[12px] uppercase disabled:cursor-not-allowed disabled:opacity-40`}
        >
          Clear Filters
        </button>
        <button
          type="button"
          onClick={onClose}
          className={`${arial} h-[43px] flex-1 rounded-[10px] bg-black text-[12px] uppercase text-white hover:bg-[#333]`}
        >
          {toMap ? "View Map" : "View Listings"} ({count})
        </button>
      </div>
    </div>
  );
}

// 16px text below desktop: iPhones zoom the page into any field with smaller text when
// it's tapped. The border is #8a8a8a (3.4:1), clearing the 3:1 contrast a field's
// outline needs (WCAG 1.4.11); the #b9b9b9 of the dashed lines is about 2:1.
// onSubmitOnly (phones): the search applies when the keyboard's Search key is tapped,
// which also closes the keyboard, rather than on every keystroke. The keyboard covers
// most of the list while typing anyway, and redrawing it per letter made typing lag on
// phones. Emptying the box still applies at once. onDone: called after a search, to close
// the box (it covers the top of the results, and the search shows as a chip).
// focusOnOpen: rather than autoFocus, which lets the browser scroll the page to the box.
function SearchBox({ query, setQuery, focusOnOpen, onSubmitOnly, onDone }) {
  const inputRef = useRef(null);
  useLayoutEffect(() => {
    if (focusOnOpen) inputRef.current.focus({ preventScroll: true });
  }, [focusOnOpen]);
  const [draft, setDraft] = useState(query);
  // Follow changes made elsewhere (a removed chip, Clear All, another tab)
  const [seen, setSeen] = useState(query);
  if (seen !== query) {
    setSeen(query);
    setDraft(query);
  }
  const value = onSubmitOnly ? draft : query;

  return (
    <form
      role="search"
      action=""
      onSubmit={(e) => {
        e.preventDefault();
        if (onSubmitOnly) setQuery(draft);
        e.currentTarget.querySelector("input")?.blur(); // closes the phone keyboard
        onDone?.();
      }}
      className="relative flex h-[30px] w-full items-center rounded-[10px] border border-[#8a8a8a] bg-white lg:min-w-0 lg:flex-1"
    >
      <img src="/v2/icons/search.svg" alt="" width={13} height={14} className="absolute left-[9px]" />
      <label className="contents">
        <span className="sr-only">Search</span>
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          value={value}
          onChange={(e) => {
            if (!onSubmitOnly) return setQuery(e.target.value);
            setDraft(e.target.value);
            if (!e.target.value) setQuery("");
          }}
          placeholder="SEARCH"
          className={`${arial} h-full w-full rounded-[10px] bg-transparent pl-[26px] pr-3 text-[16px] placeholder:text-[#6b6b6b] lg:text-[12px]`}
        />
      </label>
    </form>
  );
}

function FiltersButton({ open, onClick }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onClick}
      className={`${arial} ${barButton(open)} text-[11px] min-[360px]:text-[12px]`}
    >
      FILTERS
      <img src="/v2/icons/filters.svg" alt="" width={15} height={12} />
    </button>
  );
}

// Desktop only: turns the Starred filter on and off (phones have it in the Filters pane).
// Like the shared filters, it stays on across tabs. The star is filled while it's on, like
// the ones on the cards.
function StarredButton({ on, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`${arial} ${barButton(on)} text-[12px]`}
    >
      STARRED
      <svg width={16} height={16} viewBox="1 1 18 18" aria-hidden="true">
        <path d={STAR_PATH} fill={on ? "#EDCF25" : "none"} stroke="#1E1E1E" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

// Phones: switches between the list and the map. The one showing is filled in
// the section's colour.
function ViewToggle({ map, setMap, color }) {
  const segment = (on) => `flex h-[30px] w-[34px] items-center min-[360px]:w-[38px] justify-center rounded-[10px] ${on ? "text-white" : "text-black"}`;
  const fill = (on) => (on ? { backgroundColor: color } : undefined);
  const icon = { width: 16, height: 16, fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  return (
    <div role="group" aria-label="View" className="flex shrink-0 rounded-[10px] bg-[#f5f5f5]">
      <button type="button" aria-label="List view" aria-pressed={!map} onClick={() => setMap(false)} className={segment(!map)} style={fill(!map)}>
        <svg {...icon} viewBox="0 0 14 14">
          <path d="M4.5 2.5H13M4.5 7H13M4.5 11.5H13M1 2.5H1.5M1 7H1.5M1 11.5H1.5" />
        </svg>
      </button>
      <button type="button" aria-label="Map view" aria-pressed={map} onClick={() => setMap(true)} className={segment(map)} style={fill(map)}>
        <svg {...icon} viewBox="0 0 14 14">
          <path d="M9.36 3.45L4.64 1.09L0.5 3.45V12.91L4.64 10.55M9.36 3.45L13.5 1.09V10.55L9.36 12.91L4.64 10.55M4.64 10.55V1.09M9.36 12.91V3.45" />
        </svg>
      </button>
    </div>
  );
}

// Opens the date range pane. Venues have no dates, so Locations doesn't have it. The
// dates chosen show as a chip below, not here.
function CalendarButton({ open, onClick }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onClick}
      className={`${arial} ${barButton(open)} text-[11px] min-[360px]:text-[12px]`}
    >
      CALENDAR
      <img src="/v2/icons/calendar.svg" alt="" width={15} height={17} />
    </button>
  );
}
