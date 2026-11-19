"use client";

import { useState } from "react";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import useFormValues from "@/components/useFormValues";
import { hasErrors, validateBookingFilters } from "@/lib/validators";

export const EMPTY_BOOKING_FILTERS = { hotelId: "", status: "", from: "", to: "" };

// Filter form of the admin bookings page (FR-ADMIN-04): hotel, status, check-in dates.
// onReset is handled by the parent, which remounts this form (new `key`) to clear it.
export default function BookingFilters({ hotels, onApply, onReset }) {
  const [values, onChange] = useFormValues(EMPTY_BOOKING_FILTERS);
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();
    const { errors: validationErrors } = validateBookingFilters(values);
    setErrors(validationErrors);
    if (!hasErrors(validationErrors)) onApply(values);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid gap-4 rounded-2xl bg-white p-5 shadow-md ring-1 ring-line sm:grid-cols-2 lg:grid-cols-4"
    >
      <FormField
        as="select"
        id="hotelId"
        label="Hotel"
        value={values.hotelId}
        onChange={onChange("hotelId")}
        error={errors.hotelId}
      >
        <option value="">All hotels</option>
        {hotels.map((hotel) => (
          <option key={hotel.id} value={hotel.id}>
            {hotel.name}
          </option>
        ))}
      </FormField>
      <FormField
        as="select"
        id="status"
        label="Status"
        value={values.status}
        onChange={onChange("status")}
        error={errors.status}
      >
        <option value="">All</option>
        <option value="confirmed">Confirmed</option>
        <option value="cancelled">Cancelled</option>
      </FormField>
      <FormField
        id="from"
        label="Check-in from"
        type="date"
        value={values.from}
        onChange={onChange("from")}
        error={errors.from}
      />
      <FormField
        id="to"
        label="Check-in to"
        type="date"
        value={values.to}
        onChange={onChange("to")}
        error={errors.to}
      />
      <div className="flex gap-3 sm:col-span-2 lg:col-span-4">
        <Button type="submit">Apply filters</Button>
        <Button variant="secondary" onClick={onReset}>
          Reset
        </Button>
      </div>
    </form>
  );
}
