// Labelled input with an error message underneath (NFR-USE-03: forms have labels).
// `as` can be "input" (default), "textarea" or "select" (pass <option>s as children).
export default function FormField({ id, label, error, hint, as: Component = "input", ...inputProps }) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <Component
        id={id}
        name={id}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy || undefined}
        className={`mt-1 block w-full rounded-xl border bg-white px-3.5 py-2.5 text-base outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15 ${
          error ? "border-red-500" : "border-line"
        }`}
        {...inputProps}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 animate-fade-in text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
