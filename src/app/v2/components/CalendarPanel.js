"use client";

import { useState } from "react";
import { DayPicker } from "react-day-picker";
import { arial, DATE_PRESETS, inDateRange, todayLA } from "../lib/format";

// Replaces the list while CALENDAR is open, like FiltersPanel. Preset ranges on the
// left, a month calendar on the right: click a start day, then an end day.
export default function CalendarPanel({ tab, base, preset, range, setDate }) {
  const noun = tab === "events" ? "events" : "shows";
  const today = toDate(todayLA());
  const [month, setMonth] = useState(() => (range ? toDate(range.from) : today));
  // Set after the first click of a custom range, until the second click ends it
  const [anchor, setAnchor] = useState(null);

  const choosePreset = (p) => {
    const r = p.range();
    setAnchor(null);
    setDate(p.key, r);
    if (r) setMonth(toDate(r.from));
  };

  const clickDay = (day, modifiers) => {
    if (modifiers.disabled) return;
    const ymd = toYmd(day);
    if (!anchor) {
      setAnchor(ymd);
      setDate("custom", { from: ymd, to: ymd });
      return;
    }
    setAnchor(null);
    setDate("custom", anchor <= ymd ? { from: anchor, to: ymd } : { from: ymd, to: anchor });
  };

  const from = range && toDate(range.from);
  const to = range && toDate(range.to);
  const single = range && range.from === range.to;

  return (
    <div className="flex flex-col gap-[24px] pb-6">
      <p className={`${arial} text-[16px]`}>Find {noun} happening in a certain date range</p>

      <div className="grid grid-cols-1 gap-[28px] lg:grid-cols-[minmax(0,1fr)_266px] lg:gap-x-[22px]">
        <Column heading="DATE RANGE">
          {DATE_PRESETS.map((p) => {
            const r = p.range();
            const count = base.filter((i) => inDateRange(tab, i, r)).length;
            const selected = preset === p.key;
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={selected}
                disabled={count === 0 && !selected}
                onClick={() => choosePreset(p)}
                className={`${arial} text-left text-[16px] disabled:cursor-not-allowed disabled:opacity-40 ${selected ? "underline" : "hover:underline"}`}
              >
                {p.label} ({count})
              </button>
            );
          })}
        </Column>

        <Column heading="CUSTOM">
          <DayPicker
            month={month}
            onMonthChange={setMonth}
            startMonth={today}
            disabled={{ before: today }}
            onDayClick={clickDay}
            showOutsideDays
            weekStartsOn={0}
            modifiers={{
              range_start: from ?? [],
              range_end: to ?? [],
              range_middle: from && !single ? { after: from, before: to } : [],
              single: single ? from : [],
            }}
            modifiersClassNames={{
              range_start: single ? "" : "bg-gradient-to-r from-transparent from-50% to-[#ececec] to-50% [&>button]:bg-black [&>button]:text-white [&>button]:hover:bg-black",
              range_end: single ? "" : "bg-gradient-to-l from-transparent from-50% to-[#ececec] to-50% [&>button]:bg-black [&>button]:text-white [&>button]:hover:bg-black",
              range_middle: "bg-[#ececec]",
              single: "[&>button]:bg-black [&>button]:text-white [&>button]:hover:bg-black",
            }}
            classNames={{
              root: `${arial} relative w-full max-w-[266px] text-[14px]`,
              months: "flex",
              month: "flex w-full flex-col gap-[10px]",
              month_caption: "flex h-[28px] items-center",
              caption_label: "text-[16px]",
              nav: "absolute right-0 top-0 z-10 flex h-[28px] items-center gap-[4px]",
              button_previous:
                "flex h-[28px] w-[28px] items-center justify-center rounded-full hover:bg-[#f5f5f5] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
              button_next:
                "flex h-[28px] w-[28px] items-center justify-center rounded-full hover:bg-[#f5f5f5] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent",
              chevron: "h-[14px] w-[14px] fill-current",
              month_grid: "w-full border-collapse",
              weekdays: "",
              weekday: "h-[28px] text-center text-[12px] font-normal text-[#8a8a8a]",
              week: "",
              day: "p-0 text-center",
              day_button:
                "mx-auto flex h-[36px] w-[36px] items-center justify-center rounded-full hover:bg-[#f5f5f5] disabled:cursor-not-allowed disabled:hover:bg-transparent",
              today: "font-bold",
              outside: "text-[#b9b9b9]",
              disabled: "opacity-30",
              hidden: "invisible",
            }}
          />
          <p className={`${arial} text-[12px] text-[#6b6b6b]`}>
            {anchor ? "Now pick an end date" : "Click a start date, then an end date"}
          </p>
        </Column>
      </div>
    </div>
  );
}

function Column({ heading, children }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-[16px]">
      <p className={`${arial} text-[12px] font-bold`}>{heading}</p>
      {children}
    </div>
  );
}

// Ranges are YYYY-MM-DD strings; the calendar works in local-midnight Dates
function toDate(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toYmd(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
