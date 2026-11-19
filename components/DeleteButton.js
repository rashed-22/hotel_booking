"use client";

import { useId, useState } from "react";
import Button from "@/components/Button";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { fetchJson } from "@/lib/fetchJson";

const BLOCKED_HINT = "Has bookings, deactivate instead";

/*
 * Permanent delete button for a hotel or room (BR-05). It opens a confirmation
 * that says exactly what will be deleted. If the item ever had a booking the
 * button is disabled with a hint, and the server refuses it with 409 anyway.
 * `url` is the admin API URL of the item, e.g. /api/admin/rooms/:id.
 */
export default function DeleteButton({ url, itemName, hasBookings, deleteMessage, onDeleted }) {
  const toast = useToast();
  const hintId = useId();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    const result = await fetchJson(url, { method: "DELETE" });
    setBusy(false);
    setConfirming(false);

    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success(`${itemName} deleted.`);
    onDeleted();
  }

  return (
    <>
      {/* A disabled button shows no tooltip itself, so the wrapper carries it. */}
      <span title={hasBookings ? BLOCKED_HINT : undefined} className="inline-flex *:flex-1">
        <Button
          size="sm"
          variant="danger-outline"
          disabled={hasBookings}
          aria-describedby={hasBookings ? hintId : undefined}
          onClick={() => setConfirming(true)}
        >
          Delete
        </Button>
        {hasBookings && (
          <span id={hintId} className="sr-only">
            {BLOCKED_HINT}
          </span>
        )}
      </span>
      <ConfirmDialog
        open={confirming}
        danger
        loading={busy}
        title={`Delete ${itemName}?`}
        message={deleteMessage}
        confirmLabel="Delete permanently"
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
