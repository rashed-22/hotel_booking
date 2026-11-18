import Alert from "@/components/Alert";
import Button from "@/components/Button";

// Panel shared by the hotel and room forms: title, general error, inputs, buttons.
export default function AdminForm({ title, formError, submitting, submitLabel, onSubmit, onCancel, children }) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="animate-slide-up space-y-4 rounded-2xl bg-white p-5 shadow-md ring-1 ring-line"
    >
      <h2 className="text-xl font-bold">{title}</h2>
      <Alert message={formError} />
      {children}
      <div className="flex gap-3">
        <Button type="submit" loading={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
