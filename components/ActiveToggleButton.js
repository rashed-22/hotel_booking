"use client";

import { useState } from "react";
import Button from "@/components/Button";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { fetchJson } from "@/lib/fetchJson";

/*
 * Activate / Deactivate button for a hotel or room (BR-05: never deleted).
 * Deactivating asks for confirmation in a modal; activating is immediate.
 * `url` is the admin API URL of the item, e.g. /api/admin/hotels/:id.
 */
export default function ActiveToggleButton({ url, isActive, itemName, deactivateMessage, onChanged }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const result = await fetchJson(url, { method: "PATCH", body: { isActive: !isActive } });
    setBusy(false);
    setConfirming(false);

    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success(`${itemName} ${isActive ? "deactivated" : "activated"}.`);
    onChanged();
  }

  return (
    <>
      <Button
        size="sm"
        variant={isActive ? "danger" : "primary"}
        loading={busy && !confirming}
        onClick={isActive ? () => setConfirming(true) : toggle}
      >
        {isActive ? "Deactivate" : "Activate"}
      </Button>
      <ConfirmDialog
        open={confirming}
        danger
        loading={busy}
        title={`Deactivate ${itemName}?`}
        message={deactivateMessage}
        confirmLabel="Deactivate"
        onConfirm={toggle}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
