"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { MAX_ADVANCE_BOOKING_MONTHS, MAX_GUESTS } from "@/lib/constants";
import { addDays, addMonths, todayInHelsinki } from "@/lib/dates";
import { hasErrors, validateSearchInput } from "@/lib/validators";

// One field of the search bar: icon, small label, input and its error message.
function SearchField({ id, label, icon, error, className = "", children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted uppercase">
        <Icon name={icon} className="h-4 w-4 text-primary" />
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 animate-fade-in text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

const INPUT_CLASSES =
  "mt-1 block w-full rounded-lg border border-line bg-white px-3 py-2 text-base outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15";

/*
 * Search bar of the home page (FR-SEARCH-01). Checks the four required fields
 * in the browser with the same validateSearchInput the /search API will use,
 * then opens /search with the values in the URL (the results page is Phase 4).
 */
export default function SearchForm({ cities = [] }) {
  const router = useRouter();
  const formId = useId();
  const today = todayInHelsinki();
  const [values, setValues] = useState({ city: "", checkIn: "", checkOut: "", guests: "2" });
  const [errors, setErrors] = useState({});
  const [searching, setSearching] = useState(false);

  function handleChange(field, value) {
    setValues((previous) => {
      const next = { ...previous, [field]: value };
      // Keep the stay valid: check-out is at least one night after check-in.
      if (field === "checkIn" && value && (!next.checkOut || next.checkOut <= value)) {
        next.checkOut = addDays(value, 1);
      }
      return next;
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const { errors: validationErrors, data } = validateSearchInput(values, today);
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setSearching(true);
    router.push(`/search?${new URLSearchParams({ ...data, guests: String(data.guests) })}`);
  }

  const idFor = (field) => `${formId}-${field}`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Search rooms"
      className="grid gap-4 rounded-2xl bg-white p-4 text-ink shadow-2xl sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_auto] lg:items-start lg:p-5"
    >
      <SearchField id={idFor("city")} label="Where" icon="map-pin" error={errors.city}>
        <input
          id={idFor("city")}
          list={`${formId}-cities`}
          value={values.city}
          onChange={(event) => handleChange("city", event.target.value)}
          placeholder="Oulu, Helsinki, Tampere…"
          autoComplete="off"
          aria-invalid={errors.city ? "true" : undefined}
          aria-describedby={errors.city ? `${idFor("city")}-error` : undefined}
          className={INPUT_CLASSES}
        />
        <datalist id={`${formId}-cities`}>
          {cities.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
      </SearchField>

      <SearchField id={idFor("checkIn")} label="Check-in" icon="calendar" error={errors.checkIn}>
        <input
          id={idFor("checkIn")}
          type="date"
          min={today}
          max={addMonths(today, MAX_ADVANCE_BOOKING_MONTHS)}
          value={values.checkIn}
          onChange={(event) => handleChange("checkIn", event.target.value)}
          aria-invalid={errors.checkIn ? "true" : undefined}
          aria-describedby={errors.checkIn ? `${idFor("checkIn")}-error` : undefined}
          className={INPUT_CLASSES}
        />
      </SearchField>

      <SearchField id={idFor("checkOut")} label="Check-out" icon="calendar" error={errors.checkOut}>
        <input
          id={idFor("checkOut")}
          type="date"
          min={values.checkIn ? addDays(values.checkIn, 1) : addDays(today, 1)}
          value={values.checkOut}
          onChange={(event) => handleChange("checkOut", event.target.value)}
          aria-invalid={errors.checkOut ? "true" : undefined}
          aria-describedby={errors.checkOut ? `${idFor("checkOut")}-error` : undefined}
          className={INPUT_CLASSES}
        />
      </SearchField>

      <SearchField id={idFor("guests")} label="Guests" icon="users" error={errors.guests}>
        <select
          id={idFor("guests")}
          value={values.guests}
          onChange={(event) => handleChange("guests", event.target.value)}
          className={INPUT_CLASSES}
        >
          {Array.from({ length: MAX_GUESTS }, (_, index) => index + 1).map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? "guest" : "guests"}
            </option>
          ))}
        </select>
      </SearchField>

      <Button type="submit" variant="accent" loading={searching} className="w-full self-end sm:col-span-2 lg:col-span-1 lg:h-[3.1rem]">
        <Icon name="search" className="h-5 w-5" />
        Search
      </Button>
    </form>
  );
}
