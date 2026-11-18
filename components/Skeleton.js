// Grey pulsing placeholder shown while data loads. Size it with className.
export default function Skeleton({ className = "" }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-line ${className}`} />;
}

/** Placeholder for a grid of hotel cards. */
export function HotelGridSkeleton({ count = 3 }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading hotels">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <Skeleton className="aspect-[4/3] w-full" />
          <Skeleton className="mt-3 h-5 w-2/3" />
          <Skeleton className="mt-2 h-4 w-1/3" />
        </li>
      ))}
    </ul>
  );
}

/** Placeholder for the /search page: filter sidebar and result cards. */
export function SearchResultsSkeleton({ count = 3 }) {
  return (
    <div aria-label="Loading results" className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <Skeleton className="hidden h-80 lg:block" />
      <ul className="space-y-5">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="grid gap-4 rounded-2xl bg-white p-4 ring-1 ring-line sm:grid-cols-[16rem_minmax(0,1fr)]">
            <Skeleton className="aspect-[4/3] w-full sm:aspect-auto sm:h-44" />
            <div className="space-y-3 py-1">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-6 h-10 w-full" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Placeholder for an admin page with a title and a table. */
export function AdminPageSkeleton() {
  return (
    <div aria-label="Loading" className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
