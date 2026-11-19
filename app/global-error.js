"use client";

import Button from "@/components/Button";
import Icon from "@/components/Icon";
import "./globals.css";

// Last-resort error page for failures in the root layout itself (NFR-REL-02).
// It replaces the whole layout, so it must render its own <html> and <body>,
// and it cannot use the navbar, footer or toasts. No technical details are shown.
export default function GlobalError({ reset }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <main className="page-container flex flex-1 flex-col items-center justify-center py-20 text-center">
          <span className="flex h-20 w-20 animate-scale-in items-center justify-center rounded-full bg-red-50 text-red-600">
            <Icon name="alert" className="h-10 w-10" />
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight">BookNSnooze needs a quick nap</h1>
          <p className="mt-3 max-w-md text-muted">
            Something went wrong on our side. Please try again, and if the problem stays, come back a little later.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button onClick={reset}>Try again</Button>
          </div>
        </main>
      </body>
    </html>
  );
}
