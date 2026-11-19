"use client";

import { useEffect, useState } from "react";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { StatCardsSkeleton } from "@/components/Skeleton";
import { fetchJson } from "@/lib/fetchJson";
import { formatMonthTitle } from "@/lib/format";

/*
 * Dashboard counts (FR-ADMIN-06), loaded from GET /api/admin/stats.
 * Cards slide up one after another and each number pops in (CSS only;
 * reduced-motion users get the end state at once, see globals.css).
 */

const STAGGER_MS = 90;
// Alternate the two theme colours across the cards.
const TONES = [
  { tile: "bg-primary-soft text-primary", glow: "bg-primary/10" },
  { tile: "bg-orange-50 text-accent-ink", glow: "bg-accent/15" },
];

function toCards(stats) {
  return [
    { label: "Hotels", value: stats.hotels, detail: `${stats.activeHotels} active`, icon: "hotel" },
    { label: "Rooms", value: stats.rooms, detail: `${stats.activeRooms} active`, icon: "bed" },
    {
      label: "Upcoming bookings",
      value: stats.upcomingBookings,
      detail: "Confirmed, check-in today or later",
      icon: "calendar",
    },
    {
      label: "Bookings this month",
      value: stats.bookingsThisMonth,
      detail: `Made in ${formatMonthTitle(stats.monthStart)}`,
      icon: "ticket",
    },
  ];
}

function StatCard({ label, value, detail, icon, index }) {
  const tone = TONES[index % TONES.length];
  return (
    <div
      style={{ animationDelay: `${index * STAGGER_MS}ms` }}
      className="group relative h-full animate-slide-up overflow-hidden rounded-2xl bg-white p-5 shadow-md ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      {/* Decorative circle that grows on hover. */}
      <span
        aria-hidden="true"
        className={`absolute -top-8 -right-8 h-28 w-28 rounded-full transition-transform duration-500 group-hover:scale-125 ${tone.glow}`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-muted">{label}</p>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.tile}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      {/* key: the number pops in again when a refresh changes it */}
      <p
        key={value}
        style={{ animationDelay: `${index * STAGGER_MS + 150}ms` }}
        className="relative mt-2 animate-pop-in text-4xl font-extrabold tracking-tight"
      >
        {value}
      </p>
      <p className="relative mt-1 text-sm text-muted">{detail}</p>
    </div>
  );
}

export default function DashboardStats() {
  // { status: "loading" } | { status: "ready", stats } | { status: "error", message }
  const [state, setState] = useState({ status: "loading" });
  const [reloadCount, setReloadCount] = useState(0); // changing it loads the counts again

  // State is set in the promise callback, after the fetch; `ignore` drops an
  // answer that arrives after the component has gone or a newer load started.
  useEffect(() => {
    let ignore = false;
    fetchJson("/api/admin/stats").then((response) => {
      if (ignore) return;
      setState(
        response.ok
          ? { status: "ready", stats: response.data.stats }
          : { status: "error", message: response.error.message },
      );
    });
    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  function reload() {
    setState({ status: "loading" });
    setReloadCount((count) => count + 1);
  }

  return (
    <section aria-labelledby="stats-heading" aria-busy={state.status === "loading"}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="stats-heading" className="text-xl font-bold">
          At a glance
        </h2>
        <Button variant="secondary" size="sm" onClick={reload} loading={state.status === "loading"}>
          {state.status !== "loading" && <Icon name="refresh" className="h-4 w-4" />}
          Refresh
        </Button>
      </div>

      {state.status === "loading" && <StatCardsSkeleton />}
      {state.status === "error" && <Alert message={state.message} />}
      {state.status === "ready" && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {toCards(state.stats).map((card, index) => (
            <li key={card.label}>
              <StatCard index={index} {...card} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
