import Icon from "@/components/Icon";
import { SEARCH_SORTS } from "@/lib/constants";
import { SEARCH_SORT_LABELS } from "@/lib/format";

/*
 * "Sort by" dropdown for the search results (FR-SEARCH-06). A native <select>
 * so it works with the keyboard, screen readers and phone pickers; the
 * styling hides the browser arrow and draws our own chevron.
 */
export default function SortSelect({ value, onChange }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold">
      <Icon name="sort" className="h-4 w-4 text-primary" />
      <span className="text-muted">Sort by</span>
      <span className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-10 cursor-pointer appearance-none rounded-xl border border-line bg-white py-2 pr-9 pl-3 font-semibold text-ink shadow-sm transition outline-none hover:border-primary focus:border-primary focus:ring-4 focus:ring-primary/15"
        >
          {SEARCH_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {SEARCH_SORT_LABELS[sort]}
            </option>
          ))}
        </select>
        <Icon
          name="chevron-down"
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted"
        />
      </span>
    </label>
  );
}
