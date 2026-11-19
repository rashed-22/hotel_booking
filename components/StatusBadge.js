const BADGE_STYLES = {
  active: "bg-green-100 text-green-800",
  confirmed: "bg-green-100 text-green-800",
  inactive: "bg-zinc-200 text-zinc-700",
  cancelled: "bg-red-100 text-red-800",
};

// Green "Active" / "Confirmed", grey "Inactive", red "Cancelled" label, used in
// the admin tables and on the guest's own booking cards.
export default function StatusBadge({ status, className = "" }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${BADGE_STYLES[status] ?? BADGE_STYLES.inactive} ${className}`}
    >
      {label}
    </span>
  );
}
