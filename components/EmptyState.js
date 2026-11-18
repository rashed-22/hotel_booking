import Icon from "@/components/Icon";

// Friendly message for lists with nothing in them, with an optional action.
// `illustration` (an element) replaces the small icon when given.
export default function EmptyState({ icon = "search", illustration, title, message, children }) {
  return (
    <div className="flex animate-fade-in flex-col items-center rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
      {illustration ?? (
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Icon name={icon} className="h-7 w-7" />
        </span>
      )}
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      {message && <p className="mt-1 max-w-sm text-muted">{message}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
