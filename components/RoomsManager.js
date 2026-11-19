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
import { MAX_ROOM_CAPACITY, MIN_ROOM_CAPACITY, ROOM_TYPES } from "@/lib/constants";
import { formatPrice, roomTypeLabel } from "@/lib/format";
import { parseCommaList, parseLines, validateRoomInput } from "@/lib/validators";

/*
 * /admin/hotels/[id]/rooms: all rooms of one hotel + add/edit form.
 * A room can be deleted only if it never had a booking, otherwise it is
 * deactivated (BR-05, FR-ADMIN-03).
 */

// An empty box stays "" so the validator reports "required", and "abc" becomes
// NaN which it also refuses.
function numberOrBlank(text) {
  return text.trim() === "" ? "" : Number(text);
}

function RoomForm({ hotelId, room, onSaved, onCancel }) {
  const [values, onChange] = useFormValues({
    type: room?.type ?? "double",
    capacity: room ? String(room.capacity) : "2",
    pricePerNight: room ? String(room.pricePerNight) : "",
    amenities: (room?.amenities ?? []).join(", "),
    images: (room?.images ?? []).join("\n"),
  });

  const { fieldErrors, formError, submitting, submit } = useApiForm({
    url: room ? `/api/admin/rooms/${room.id}` : "/api/admin/rooms",
    method: room ? "PUT" : "POST",
    onSuccess: onSaved,
  });

  function handleSubmit(event) {
    event.preventDefault();
    const body = {
      hotelId,
      type: values.type,
      capacity: numberOrBlank(values.capacity),
      pricePerNight: numberOrBlank(values.pricePerNight),
      amenities: parseCommaList(values.amenities),
      images: parseLines(values.images),
    };
    submit(body, validateRoomInput(body, { requireHotelId: true }).errors);
  }

  return (
    <AdminForm
      title={room ? "Edit room" : "Add a room"}
      formError={formError}
      submitting={submitting}
      submitLabel={room ? "Save changes" : "Create room"}
      onSubmit={handleSubmit}
      onCancel={onCancel}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          as="select"
          id="type"
          label="Room type"
          value={values.type}
          onChange={onChange("type")}
          error={fieldErrors.type}
        >
          {ROOM_TYPES.map((type) => (
            <option key={type} value={type}>
              {roomTypeLabel(type)}
            </option>
          ))}
        </FormField>
        <FormField
          id="capacity"
          label="Capacity (guests)"
          type="number"
          min={MIN_ROOM_CAPACITY}
          max={MAX_ROOM_CAPACITY}
          step="1"
          inputMode="numeric"
          required
          value={values.capacity}
          onChange={onChange("capacity")}
          error={fieldErrors.capacity}
        />
        <FormField
          id="pricePerNight"
          label="Price per night (EUR)"
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          required
          value={values.pricePerNight}
          onChange={onChange("pricePerNight")}
          error={fieldErrors.pricePerNight}
        />
      </div>
      <CatalogListFields
        values={values}
        onChange={onChange}
        errors={fieldErrors}
        amenitiesHint="Separate with commas, e.g. Balcony, Mini bar, Sea view"
        imagesHint="One URL per line (https://...)."
      />
    </AdminForm>
  );
}

export default function RoomsManager({ hotel }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | "new" | room

  function handleSaved() {
    toast.success(editing === "new" ? "Room created." : "Room saved.");
    setEditing(null);
    router.refresh();
  }

  const columns = [
    {
      key: "type",
      header: "Type",
      cardSlot: "title",
      render: (room) => <span className="font-semibold">{roomTypeLabel(room.type)}</span>,
    },
    { key: "capacity", header: "Capacity" },
    {
      key: "pricePerNight",
      header: "Price / night",
      className: "whitespace-nowrap",
      render: (room) => `EUR ${formatPrice(room.pricePerNight)}`,
    },
    { key: "amenities", header: "Amenities", render: (room) => room.amenities.join(", ") || "–" },
    {
      key: "status",
      header: "Status",
      cardSlot: "status",
      render: (room) => <StatusBadge status={room.isActive ? "active" : "inactive"} />,
    },
    {
      key: "actions",
      header: "Actions",
      cardSlot: "actions",
      render: (room) => (
        <>
          <Button size="sm" variant="secondary" onClick={() => setEditing(room)}>
            Edit
          </Button>
          <ActiveToggleButton
            url={`/api/admin/rooms/${room.id}`}
            isActive={room.isActive}
            itemName={`this ${roomTypeLabel(room.type).toLowerCase()}`}
            deactivateMessage="It will no longer appear for guests. Existing bookings are kept."
            onChanged={() => router.refresh()}
          />
          <DeleteButton
            url={`/api/admin/rooms/${room.id}`}
            itemName={`This ${roomTypeLabel(room.type).toLowerCase()}`}
            hasBookings={room.hasBookings}
            deleteMessage={`This permanently deletes this ${roomTypeLabel(room.type).toLowerCase()} of ${hotel.name}. This cannot be undone.`}
            onDeleted={() => router.refresh()}
          />
        </>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/hotels"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          <Icon name="arrow-left" className="h-4 w-4" />
          All hotels
        </Link>
        {/* The city stays under the hotel name, also when the button wraps below on a phone. */}
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-3 text-3xl font-extrabold tracking-tight">
              Rooms: {hotel.name}
              {!hotel.isActive && <StatusBadge status="inactive" />}
            </h1>
            <p className="text-muted">{hotel.city}</p>
          </div>
          {!editing && (
            <Button onClick={() => setEditing("new")}>
              <Icon name="plus" className="h-4 w-4" />
              Add room
            </Button>
          )}
        </div>
      </div>

      {editing && (
        <RoomForm
          key={editing === "new" ? "new" : editing.id}
          hotelId={hotel.id}
          room={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}

      <AdminTable
        caption={`Rooms of ${hotel.name}`}
        columns={columns}
        rows={hotel.rooms}
        emptyIcon="bed"
        emptyTitle="No rooms yet"
        emptyMessage="Add the first room of this hotel."
      />
    </div>
  );
}
