"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ActiveToggleButton from "@/components/ActiveToggleButton";
import AdminForm from "@/components/AdminForm";
import AdminTable from "@/components/AdminTable";
import Button from "@/components/Button";
import CatalogListFields from "@/components/CatalogListFields";
import DeleteButton from "@/components/DeleteButton";
import FormField from "@/components/FormField";
import Icon from "@/components/Icon";
import StatusBadge from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import useApiForm from "@/components/useApiForm";
import useFormValues from "@/components/useFormValues";
import { pluralize } from "@/lib/format";
import { parseCommaList, parseLines, validateHotelInput } from "@/lib/validators";

/*
 * /admin/hotels: table of ALL hotels (also inactive) + add/edit form.
 * A hotel can be deleted only if it never had a booking, otherwise it is
 * deactivated (BR-05, FR-ADMIN-02).
 * After every change we call router.refresh() so the server page loads the
 * new list.
 */

function HotelForm({ hotel, onSaved, onCancel }) {
  // The form keeps plain text. Lists are typed as text and split on submit.
  const [values, onChange] = useFormValues({
    name: hotel?.name ?? "",
    city: hotel?.city ?? "",
    address: hotel?.address ?? "",
    description: hotel?.description ?? "",
    amenities: (hotel?.amenities ?? []).join(", "),
    images: (hotel?.images ?? []).join("\n"),
  });

  const { fieldErrors, formError, submitting, submit } = useApiForm({
    url: hotel ? `/api/admin/hotels/${hotel.id}` : "/api/admin/hotels",
    method: hotel ? "PUT" : "POST",
    onSuccess: onSaved,
  });

  function handleSubmit(event) {
    event.preventDefault();
    const body = {
      ...values,
      amenities: parseCommaList(values.amenities),
      images: parseLines(values.images),
    };
    // Same rules as the server (FR-ADMIN-07); the server checks again.
    submit(body, validateHotelInput(body).errors);
  }

  return (
    <AdminForm
      title={hotel ? `Edit ${hotel.name}` : "Add a hotel"}
      formError={formError}
      submitting={submitting}
      submitLabel={hotel ? "Save changes" : "Create hotel"}
      onSubmit={handleSubmit}
      onCancel={onCancel}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="name"
          label="Name"
          required
          value={values.name}
          onChange={onChange("name")}
          error={fieldErrors.name}
        />
        <FormField
          id="city"
          label="City"
          required
          value={values.city}
          onChange={onChange("city")}
          error={fieldErrors.city}
        />
      </div>
      <FormField
        id="address"
        label="Address"
        required
        value={values.address}
        onChange={onChange("address")}
        error={fieldErrors.address}
      />
      <FormField
        as="textarea"
        rows={4}
        id="description"
        label="Description"
        required
        value={values.description}
        onChange={onChange("description")}
        error={fieldErrors.description}
      />
      <CatalogListFields
        values={values}
        onChange={onChange}
        errors={fieldErrors}
        amenitiesHint="Separate with commas, e.g. Free WiFi, Sauna, Breakfast"
        imagesHint="One URL per line (https://...). The first one is the main image."
      />
    </AdminForm>
  );
}

export default function HotelsManager({ hotels }) {
  const router = useRouter();
  const toast = useToast();
  // null = form closed, "new" = add form, otherwise the hotel being edited
  const [editing, setEditing] = useState(null);

  function handleSaved() {
    toast.success(editing === "new" ? "Hotel created." : "Hotel saved.");
    setEditing(null);
    router.refresh();
  }

  const columns = [
    {
      key: "name",
      header: "Hotel",
      cardSlot: "title",
      render: (hotel) => (
        <>
          <div className="font-semibold">{hotel.name}</div>
          <div className="text-xs text-muted">{hotel.address}</div>
        </>
      ),
    },
    { key: "city", header: "City" },
    {
      key: "rooms",
      header: "Rooms",
      render: (hotel) => (
        <Link
          href={`/admin/hotels/${hotel.id}/rooms`}
          className="font-medium whitespace-nowrap text-primary hover:underline"
        >
          {hotel.activeRoomCount} of {hotel.roomCount} rooms active
        </Link>
      ),
    },
    {
      key: "status",
      header: "Status",
      cardSlot: "status",
      render: (hotel) => <StatusBadge status={hotel.isActive ? "active" : "inactive"} />,
    },
    {
      key: "actions",
      header: "Actions",
      cardSlot: "actions",
      render: (hotel) => (
        <>
          <Button size="sm" variant="secondary" onClick={() => setEditing(hotel)}>
            Edit
          </Button>
          <Button size="sm" variant="secondary" href={`/admin/hotels/${hotel.id}/rooms`}>
            Rooms
          </Button>
          <ActiveToggleButton
            url={`/api/admin/hotels/${hotel.id}`}
            isActive={hotel.isActive}
            itemName={hotel.name}
            deactivateMessage="It will disappear from the public list and from search. Its bookings are kept."
            onChanged={() => router.refresh()}
          />
          <DeleteButton
            url={`/api/admin/hotels/${hotel.id}`}
            itemName={hotel.name}
            hasBookings={hotel.hasBookings}
            deleteMessage={`This permanently deletes ${hotel.name} and ${pluralize(hotel.roomCount, "room")}. This cannot be undone.`}
            onDeleted={() => router.refresh()}
          />
        </>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">Hotels</h1>
        {!editing && (
          <Button onClick={() => setEditing("new")}>
            <Icon name="plus" className="h-4 w-4" />
            Add hotel
          </Button>
        )}
      </div>

      {editing && (
        <HotelForm
          // A new key resets the form when switching between hotels.
          key={editing === "new" ? "new" : editing.id}
          hotel={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}

      <AdminTable
        caption="Hotels"
        columns={columns}
        rows={hotels}
        emptyIcon="hotel"
        emptyTitle="No hotels yet"
        emptyMessage="Add the first hotel to get started."
      />
    </div>
  );
}
