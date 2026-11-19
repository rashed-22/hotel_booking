"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import DateRangePicker from "@/components/DateRangePicker";
import Icon from "@/components/Icon";
import { MAX_GUESTS } from "@/lib/constants";
import { todayInHelsinki } from "@/lib/dates";
import { pluralize } from "@/lib/format";
import { searchUrl } from "@/lib/urls";
import { hasErrors, validateSearchInput } from "@/lib/validators";

const GUEST_COUNTS = Array.from({ length: MAX_GUESTS }, (_, index) => index + 1);

const SELECT_CLASSES =
  "mt-1 block w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base outline-none transition hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/15";

// One field of the search bar: icon, small label, the control and its error message.
function SearchField({ id, label, icon, error, errorId, children }) {
  return (
    <div>
      <label htmlFor={id} className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted uppercase">
        <Icon name={icon} className="h-4 w-4 text-primary" />
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId} className="mt-1 animate-fade-in text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/*
 * Search bar (FR-SEARCH-01) on the home page and on top of /search.
 * Checks the four required fields in the browser with the same
 * validateSearchInput the server uses, then opens /search with the values in
 * the URL (so a search can be shared, bookmarked and refreshed).
 */
export default function SearchForm({ cities = [], initialValues = {} }) {
  const router = useRouter();
  const formId = useId();
  const today = todayInHelsinki();
  const [values, setValues] = useState({
    city: initialValues.city ?? "",
    checkIn: initialValues.checkIn ?? "",
    checkOut: initialValues.checkOut ?? "",
    guests: String(initialValues.guests ?? 2),
  });
  const [errors, setErrors] = useState({});
  // isPending stays true until the results page has loaded.
  const [isPending, startTransition] = useTransition();

  // A city typed into the URL by hand still shows up as selected.
  const cityOptions = values.city && !cities.includes(values.city) ? [values.city, ...cities] : cities;

  function update(changes) {
    setValues((previous) => ({ ...previous, ...changes }));
    // Hide the messages of the fields the user just changed.
    setErrors((previous) => {
      const remaining = { ...previous };
      for (const field of Object.keys(changes)) delete remaining[field];
      return remaining;
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const { errors: validationErrors, data } = validateSearchInput(values, today);
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;
    startTransition(() => router.push(searchUrl(data)));
  }

  const idFor = (field) => `${formId}-${field}`;
  const dateError = errors.checkIn ?? errors.checkOut;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Search rooms"
      className="grid gap-4 rounded-2xl bg-white p-4 text-ink shadow-2xl sm:grid-cols-2 lg:grid-cols-[1fr_1.6fr_0.8fr_auto] lg:items-start lg:p-5"
    >
      <SearchField id={idFor("city")} label="Where" icon="map-pin" error={errors.city} errorId={idFor("city-error")}>
        <select
          id={idFor("city")}
          value={values.city}
          onChange={(event) => update({ city: event.target.value })}
          aria-invalid={errors.city ? "true" : undefined}
          aria-describedby={errors.city ? idFor("city-error") : undefined}
          className={SELECT_CLASSES}
        >
          <option value="">Choose a city</option>
          {cityOptions.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </SearchField>

      <SearchField id={idFor("dates")} label="Dates" icon="calendar" error={dateError} errorId={idFor("dates-error")}>
        <DateRangePicker
          id={idFor("dates")}
          checkIn={values.checkIn}
          checkOut={values.checkOut}
          today={today}
          onChange={update}
          invalid={Boolean(dateError)}
          describedBy={dateError ? idFor("dates-error") : undefined}
        />
      </SearchField>

      <SearchField
        id={idFor("guests")}
        label="Guests"
        icon="users"
        error={errors.guests}
        errorId={idFor("guests-error")}
      >
        <select
          id={idFor("guests")}
          value={values.guests}
          onChange={(event) => update({ guests: event.target.value })}
          className={SELECT_CLASSES}
        >
          {GUEST_COUNTS.map((count) => (
            <option key={count} value={count}>
              {pluralize(count, "guest")}
            </option>
          ))}
        </select>
      </SearchField>

      <Button
        type="submit"
        variant="accent"
        loading={isPending}
        className="w-full self-end sm:col-span-2 lg:col-span-1 lg:h-[3.1rem]"
      >
        {!isPending && <Icon name="search" className="h-5 w-5" />}
        Search
      </Button>
    </form>
  );
}
