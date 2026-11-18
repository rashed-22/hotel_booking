"use client";

import { useState } from "react";
import { fetchJson } from "@/lib/fetchJson";
import { hasErrors } from "@/lib/validators";

/**
 * Shared submit logic for every form that talks to our JSON API:
 * client-side errors first, then the request, then field errors and a
 * general message from the API error format (SRS 5.3).
 *
 *   const form = useApiForm({ url, method, onSuccess });
 *   form.submit(body, clientErrors);   // clientErrors from the shared validator
 *
 * `submitting` stays true after a success on purpose: the form is then
 * closed or the page navigates away, so the button never flashes back.
 */
export default function useApiForm({ url, method = "POST", onSuccess }) {
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(body, clientErrors = {}) {
    setFormError("");
    if (hasErrors(clientErrors)) {
      setFieldErrors(clientErrors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    const result = await fetchJson(url, { method, body });
    if (!result.ok) {
      setSubmitting(false);
      setFieldErrors(result.error.fields);
      setFormError(result.error.message);
      return;
    }
    await onSuccess(result.data);
  }

  return { fieldErrors, formError, submitting, submit };
}
