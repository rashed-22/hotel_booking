import EmptyState from "@/components/EmptyState";

const BADGE_STYLES = {
  active: "bg-green-100 text-green-800",
  confirmed: "bg-green-100 text-green-800",
  inactive: "bg-zinc-200 text-zinc-700",
  cancelled: "bg-red-100 text-red-800",
};

// Green "Active" / grey "Inactive" / red "Cancelled" label used in admin tables.
export function StatusBadge({ status }) {
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE_STYLES[status] ?? BADGE_STYLES.inactive}`}
    >
      {label}
    </span>
  );
}

/*
 * Simple table for the admin pages. On a narrow screen it scrolls sideways
 * instead of breaking the layout. With no rows it shows a friendly empty state.
 *
 * columns: [{ key, header, render?(row), className? }]
 *   - without `render`, the cell shows row[key]
 */
export default function AdminTable({
  columns,
  rows,
  rowKey = "id",
  caption,
  emptyIcon = "search",
  emptyTitle = "Nothing here yet",
  emptyMessage,
}) {
  if (rows.length === 0) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} message={emptyMessage} />;
  }

  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-md ring-1 ring-line">
      <table className="w-full min-w-[40rem] text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-canvas text-xs tracking-wide text-muted uppercase">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={`px-4 py-3 font-bold ${column.className ?? ""}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row[rowKey]} className="transition-colors hover:bg-primary-soft/40">
              {columns.map((column) => (
                <td key={column.key} className={`px-4 py-3 align-middle ${column.className ?? ""}`}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
