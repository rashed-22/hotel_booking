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
          <li
            key={index}
            className="grid gap-4 rounded-2xl bg-white p-4 ring-1 ring-line sm:grid-cols-[16rem_minmax(0,1fr)]"
          >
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

/** Placeholder for the booking summary: hotel photo + stay card and the price card. */
export function BookingSummarySkeleton() {
  return (
    <div aria-label="Loading booking" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="space-y-6">
        <Skeleton className="aspect-[16/9] w-full sm:aspect-[21/9]" />
        <Skeleton className="h-56 w-full" />
      </div>
      <Skeleton className="h-80 w-full" />
    </div>
  );
}

/** Placeholder for the "My bookings" list. */
export function BookingListSkeleton({ count = 2 }) {
  return (
    <div aria-label="Loading bookings">
      <Skeleton className="h-12 w-full max-w-xs" />
      <ul className="mt-6 space-y-5">
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            className="grid gap-4 rounded-2xl bg-white p-4 ring-1 ring-line sm:grid-cols-[14rem_minmax(0,1fr)]"
          >
            <Skeleton className="aspect-[16/9] w-full sm:aspect-auto sm:h-44" />
            <div className="space-y-3 py-1">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-6 h-9 w-full" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Placeholder for the profile page: profile card and the form. */
export function ProfileSkeleton() {
  return (
    <div aria-label="Loading profile" className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <Skeleton className="h-80 w-full" />
      <div className="space-y-6">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    </div>
  );
}

/** Placeholder for the dashboard stat cards. */
export function StatCardsSkeleton({ count = 4 }) {
  return (
    <ul aria-label="Loading counts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <Skeleton className="h-36 w-full" />
        </li>
      ))}
    </ul>
  );
}
