"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";

const COPIED_FEEDBACK_MS = 2000;

/**
 * Copies `text` to the clipboard and briefly shows a tick.
 * @param {{text: string, label: string}} props label is read by screen readers
 */
export default function CopyButton({ text, label }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to the clipboard.");
      setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    } catch {
      toast.error("Could not copy. Please select the text and copy it yourself.");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-white text-muted sm:h-9 sm:w-9 transition hover:-translate-y-0.5 hover:border-primary hover:text-primary"
    >
      <Icon name={copied ? "check" : "copy"} className="h-4 w-4" />
    </button>
  );
}
