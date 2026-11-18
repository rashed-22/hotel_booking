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
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${BADGE_STYLES[status] ?? BADGE_STYLES.inactive}`}
    >
      {label}
    </span>
  );
}

// Tighter cells until xl: from md to lg the table has only ~720 px next to the
// admin menu, and the 7 booking columns must fit without scrolling.
const CELL_PADDING = "px-3 py-3 xl:px-4";

function cellContent(column, row) {
  return column.render ? column.render(row) : row[column.key];
}

// Below md: every row is a card. Title and status share the top line, the
// other columns become "label  value" lines, and the actions sit at the bottom.
function RowCards({ columns, rows, rowKey, caption }) {
  const title = columns.find((column) => column.cardSlot === "title");
  const status = columns.find((column) => column.cardSlot === "status");
  const actions = columns.find((column) => column.cardSlot === "actions");
  const fields = columns.filter((column) => !column.cardSlot);

  return (
    <ul className="space-y-3 md:hidden" aria-label={caption}>
      {rows.map((row) => {
        const rowActions = actions && cellContent(actions, row);
        return (
          <li key={row[rowKey]} className="animate-fade-in rounded-2xl bg-white p-4 shadow-md ring-1 ring-line">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 break-words">{title && cellContent(title, row)}</div>
              {status && <div className="shrink-0">{cellContent(status, row)}</div>}
            </div>

            {fields.length > 0 && (
              <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
                {fields.map((column) => (
                  <div key={column.key} className="contents">
                    <dt className="text-muted">{column.header}</dt>
                    <dd className="break-words">{cellContent(column, row)}</dd>
                  </div>
                ))}
              </dl>
            )}

            {/* *:flex-1 makes the buttons share the full card width evenly. */}
            {rowActions && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4 *:flex-1">{rowActions}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// From md up: a normal table. It still scrolls inside its own card if a long
// value makes it wider than the space, so the page itself never scrolls sideways.
function RowTable({ columns, rows, rowKey, caption }) {
  return (
    <div className="hidden overflow-x-auto rounded-2xl bg-white shadow-md ring-1 ring-line md:block">
      <table className="w-full text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-canvas text-xs tracking-wide text-muted uppercase">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={`${CELL_PADDING} font-bold whitespace-nowrap ${column.className ?? ""}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row[rowKey]} className="transition-colors hover:bg-primary-soft/40">
              {columns.map((column) => (
                <td key={column.key} className={`${CELL_PADDING} align-middle ${column.className ?? ""}`}>
                  {column.cardSlot === "actions" ? (
                    <div className="flex flex-wrap gap-2">{cellContent(column, row)}</div>
                  ) : (
                    cellContent(column, row)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/*
 * Responsive list for the admin pages (hotels, rooms, bookings): stacked cards
 * on phones, a table from the md breakpoint. Both are built from the same
 * column list, so each page describes its columns only once. With no rows it
 * shows a friendly empty state.
 *
 * columns: [{ key, header, render?(row), className?, cardSlot? }]
 *   - without `render`, the cell shows row[key]
 *   - cardSlot "title" | "status" | "actions" places the column in the card's
 *     heading, top-right corner or button row; other columns become labelled lines
 *   - an "actions" render returns just the buttons (a fragment); the wrapper
 *     is added here, and a row without actions can return null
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
    <>
      <RowCards columns={columns} rows={rows} rowKey={rowKey} caption={caption} />
      <RowTable columns={columns} rows={rows} rowKey={rowKey} caption={caption} />
    </>
  );
}
