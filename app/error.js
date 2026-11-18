"use client";

import Button from "@/components/Button";
import Icon from "@/components/Icon";

// Error state for any page that fails while rendering. No technical details
// are shown to the visitor (NFR-REL-02).
export default function ErrorPage({ reset }) {
  return (
    <main className="page-container flex flex-1 flex-col items-center justify-center py-20 text-center">
      <span className="flex h-20 w-20 animate-scale-in items-center justify-center rounded-full bg-red-50 text-red-600">
        <Icon name="alert" className="h-10 w-10" />
      </span>
      <h1 className="mt-6 text-4xl font-extrabold tracking-tight">Something went wrong</h1>
      <p className="mt-3 max-w-md text-muted">
        We could not load this page. Please try again, and if the problem stays, come back a little later.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button href="/" variant="secondary">
          Back to home
        </Button>
      </div>
    </main>
  );
}
