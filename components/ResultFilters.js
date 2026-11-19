"use client";

import { ROOM_TYPES } from "@/lib/constants";
import { formatPrice, roomTypeLabel } from "@/lib/format";

const SLIDER_CLASSES = "mt-1 h-6 w-full cursor-pointer accent-primary";

function chipClasses(selected, disabled) {
  if (selected) return "border-primary bg-primary text-white shadow-md";
  if (disabled) return "cursor-not-allowed border-line text-muted/50";
  return "border-line bg-white text-ink hover:-translate-y-0.5 hover:border-primary hover:text-primary";
}

/*
 * Price range and room type filters (FR-SEARCH-05). Purely visual: it shows
 * the current filters and reports changes; SearchResults applies them.
 * A slider pushed all the way to its end means "no limit" (null).
 */
export default function ResultFilters({ filters, bounds, typeCounts, onChange }) {
  const shownMin = Math.max(filters.minPrice ?? bounds.min, bounds.min);
  const shownMax = Math.min(filters.maxPrice ?? bounds.max, bounds.max);
  const hasPriceRange = bounds.max > bounds.min;

  // Keep min <= max: moving one slider past the other pushes the other along.
  function changeMin(value) {
    onChange({
      minPrice: value <= bounds.min ? null : value,
      ...(value > shownMax && { maxPrice: value >= bounds.max ? null : value }),
    });
  }
  function changeMax(value) {
    onChange({
      maxPrice: value >= bounds.max ? null : value,
      ...(value < shownMin && { minPrice: value <= bounds.min ? null : value }),
    });
  }

  return (
    <div className="space-y-6">
      {hasPriceRange && (
        <fieldset>
          <legend className="text-sm font-bold">Price per night</legend>
          <p className="mt-1 text-lg font-extrabold text-primary" aria-live="polite">
            EUR {formatPrice(shownMin)} – EUR {formatPrice(shownMax)}
          </p>
          <label className="mt-3 block text-xs font-semibold text-muted">
            Minimum
            <input
              type="range"
              min={bounds.min}
              max={bounds.max}
              value={shownMin}
              onChange={(event) => changeMin(Number(event.target.value))}
              className={SLIDER_CLASSES}
            />
          </label>
          <label className="mt-2 block text-xs font-semibold text-muted">
            Maximum
            <input
              type="range"
              min={bounds.min}
              max={bounds.max}
              value={shownMax}
              onChange={(event) => changeMax(Number(event.target.value))}
              className={SLIDER_CLASSES}
            />
          </label>
        </fieldset>
      )}

      <fieldset>
        <legend className="text-sm font-bold">Room type</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {[null, ...ROOM_TYPES].map((type) => {
            const count = type === null ? null : (typeCounts[type] ?? 0);
            const selected = filters.type === type;
            const disabled = count === 0 && !selected;
            return (
              <button
                key={type ?? "any"}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => onChange({ type })}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition duration-200 ${chipClasses(selected, disabled)}`}
              >
                {type === null ? "Any type" : roomTypeLabel(type)}
                {count !== null && <span className={selected ? "text-white/80" : "text-muted"}> ({count})</span>}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
