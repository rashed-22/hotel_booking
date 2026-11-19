import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { pageCount as countPages } from "@/lib/pagination";

// Previous / Next controls with "Page X of Y". Renders nothing for a single
// page, so the controls only appear when there is more than one page (FR-SEARCH-07).
export default function Pagination({ page, pageSize, total, onPageChange }) {
  const pageCount = countPages(total, pageSize);
  if (pageCount === 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        <Icon name="chevron-left" className="h-4 w-4" />
        Previous
      </Button>
      <p className="text-sm text-muted" aria-live="polite">
        Page {page} of {pageCount} ({total} in total)
      </p>
      <Button variant="secondary" size="sm" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
        Next
        <Icon name="chevron-right" className="h-4 w-4" />
      </Button>
    </nav>
  );
}
