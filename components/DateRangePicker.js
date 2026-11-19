"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { nightsBetween } from "@/lib/bookingRules";
import { MAX_ADVANCE_BOOKING_MONTHS, MAX_STAY_NIGHTS } from "@/lib/constants";
import { addDays, addMonths, monthGrid, startOfMonth } from "@/lib/dates";
import { formatLongDate, formatMonthTitle, formatShortDate, pluralize } from "@/lib/format";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
// Arrow keys move the focused day by this many days.
const KEY_STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/**
 * Which days can be clicked. BR-03 is shown in the calendar itself:
 *  - never before today or more than 12 months ahead
 *  - while choosing check-out, at most 30 nights after check-in
 */
function isDayDisabled(day, { today, lastCheckIn, checkIn, choosingCheckOut }) {
  if (day < today) return true;
  if (choosingCheckOut && day > checkIn) return day > addDays(checkIn, MAX_STAY_NIGHTS);
  return day > lastCheckIn;
}

// Colours of one day: chosen ends, days in between, hover preview, plain.
function dayClasses({ isEnd, inRange, inPreview, isToday, disabled }) {
  if (disabled) return "cursor-not-allowed text-muted/40";
  if (isEnd) return "z-10 scale-105 rounded-lg bg-primary font-bold text-white shadow-md";
  if (inRange) return "bg-primary-soft font-semibold text-primary-dark";
  if (inPreview) return "bg-primary-soft/60 text-primary-dark";
  return `rounded-lg hover:bg-primary-soft hover:text-primary ${isToday ? "font-extrabold text-primary" : ""}`;
}

function CalendarMonth({ monthStart, selection, onPick, onHover, className = "" }) {
  const { checkIn, checkOut, hoverDay, today, choosingCheckOut } = selection;
  // While choosing check-out, preview the range up to the day under the mouse.
  const previewEnd = choosingCheckOut && hoverDay && hoverDay > checkIn ? hoverDay : null;

  return (
    <div className={className}>
      <h3 className="mb-3 text-center text-sm font-bold">{formatMonthTitle(monthStart)}</h3>
      <div className="grid grid-cols-7 gap-y-1 text-center" role="grid" aria-label={formatMonthTitle(monthStart)}>
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="pb-1 text-xs font-semibold text-muted" aria-hidden="true">
            {weekday}
          </span>
        ))}
        {monthGrid(monthStart).map((day, index) => {
          if (!day) return <span key={`blank-${index}`} />;
          const disabled = isDayDisabled(day, selection);
          const isEnd = day === checkIn || day === checkOut;
          return (
            <button
              key={day}
              type="button"
              data-date={day}
              disabled={disabled}
              aria-pressed={isEnd}
              aria-label={formatLongDate(day)}
              onClick={() => onPick(day)}
              onMouseEnter={() => onHover(day)}
              onFocus={() => onHover(day)}
              className={`relative h-10 text-sm transition duration-150 ${dayClasses({
                isEnd,
                disabled,
                isToday: day === today,
                inRange: checkOut && day > checkIn && day < checkOut,
                inPreview: previewEnd && day > checkIn && day <= previewEnd,
              })}`}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/*
 * Check-in / check-out picker (Tailwind only, no date library). The first
 * click picks check-in, the second check-out; the number of nights updates
 * live. One month on phones, two side by side from the md breakpoint.
 * Keyboard: Tab to a day, arrow keys to move, Enter to pick, Escape to close.
 */
export default function DateRangePicker({ id, checkIn, checkOut, today, onChange, invalid = false, describedBy }) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(startOfMonth(checkIn || today));
  const [hoverDay, setHoverDay] = useState(null);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const lastCheckIn = addMonths(today, MAX_ADVANCE_BOOKING_MONTHS);
  const choosingCheckOut = Boolean(checkIn) && !checkOut;
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const selection = { checkIn, checkOut, hoverDay, today, lastCheckIn, choosingCheckOut };

  // Close when the user clicks anywhere outside the picker.
  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  function toggle() {
    if (!open) {
      setViewMonth(startOfMonth(checkIn || today));
      // Keyboard users land on the chosen check-in (or today) so the arrow keys work at once.
      const startDay = checkIn || today;
      requestAnimationFrame(() => {
        containerRef.current?.querySelector(`[data-date="${startDay}"]:not(:disabled)`)?.focus();
      });
    }
    setOpen(!open);
  }

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function pickDay(day) {
    if (choosingCheckOut && day > checkIn) {
      onChange({ checkIn, checkOut: day });
      close();
    } else {
      // First click, or a day before check-in: start a new range.
      onChange({ checkIn: day, checkOut: "" });
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    const step = KEY_STEPS[event.key];
    const focusedDay = event.target.dataset?.date;
    if (!step || !focusedDay) return;
    event.preventDefault();
    containerRef.current.querySelector(`[data-date="${addDays(focusedDay, step)}"]:not(:disabled)`)?.focus();
  }

  const canGoBack = viewMonth > startOfMonth(today);
  const canGoForward = viewMonth < startOfMonth(lastCheckIn);
  const statusText = choosingCheckOut
    ? "Now choose your check-out date"
    : nights > 0
      ? `${pluralize(nights, "night")} · ${formatShortDate(checkIn)} – ${formatShortDate(checkOut)}`
      : "Choose your check-in date";

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={describedBy}
        className={`mt-1 flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2.5 text-left text-base transition outline-none focus:border-primary focus:ring-4 focus:ring-primary/15 ${
          invalid ? "border-red-400" : "border-line hover:border-primary/50"
        }`}
      >
        <span className={`truncate ${checkIn ? "text-ink" : "text-muted"}`}>
          {checkIn ? formatShortDate(checkIn) : "Check-in"}
          <span className="mx-1.5 text-muted" aria-hidden="true">
            →
          </span>
          {checkOut ? formatShortDate(checkOut) : "Check-out"}
        </span>
        {nights > 0 && (
          // key replays the pop animation each time the number changes
          <span
            key={nights}
            className="shrink-0 animate-scale-in rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent-ink"
          >
            {pluralize(nights, "night")}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose your dates"
          className="absolute top-full left-0 z-30 mt-2 w-[calc(100vw-2rem)] max-w-[22rem] origin-top-left animate-scale-in rounded-2xl bg-white p-4 text-ink shadow-2xl ring-1 ring-line md:w-[40rem] md:max-w-none"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMonth(addMonths(viewMonth, -1))}
              disabled={!canGoBack}
              aria-label="Previous month"
              className="rounded-full p-3 transition hover:bg-primary-soft hover:text-primary disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <Icon name="chevron-left" className="h-5 w-5" />
            </button>
            <p aria-live="polite" className="text-sm font-semibold text-primary">
              {statusText}
            </p>
            <button
              type="button"
              onClick={() => setViewMonth(addMonths(viewMonth, 1))}
              disabled={!canGoForward}
              aria-label="Next month"
              className="rounded-full p-3 transition hover:bg-primary-soft hover:text-primary disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <Icon name="chevron-right" className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 grid gap-6 md:grid-cols-2" onMouseLeave={() => setHoverDay(null)}>
            <CalendarMonth monthStart={viewMonth} selection={selection} onPick={pickDay} onHover={setHoverDay} />
            <CalendarMonth
              monthStart={addMonths(viewMonth, 1)}
              selection={selection}
              onPick={pickDay}
              onHover={setHoverDay}
              className="hidden md:block"
            />
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm">
            <span className="text-muted">Max {MAX_STAY_NIGHTS} nights</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onChange({ checkIn: "", checkOut: "" })}
                className="rounded-lg px-3 py-1.5 font-semibold text-muted transition hover:bg-canvas hover:text-ink"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={close}
                className="rounded-lg bg-primary px-3 py-1.5 font-semibold text-white transition hover:bg-primary-dark"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
