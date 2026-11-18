import Button from "@/components/Button";
import Icon from "@/components/Icon";

export const metadata = { title: "Page not found – BookNSnooze" };

// Custom 404 page: shown for unknown URLs and whenever a page calls notFound().
export default function NotFound() {
  return (
    <main className="page-container flex flex-1 flex-col items-center justify-center py-20 text-center">
      <span className="flex h-20 w-20 animate-scale-in items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon name="bed" className="h-10 w-10" />
      </span>
      <p className="mt-6 text-sm font-bold tracking-widest text-accent-dark uppercase">Error 404</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">This room is empty</h1>
      <p className="mt-3 max-w-md text-muted">
        We could not find the page you were looking for. It may have moved, or the hotel is no longer listed.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button href="/">Back to home</Button>
        <Button href="/hotels" variant="secondary">
          Browse hotels
        </Button>
      </div>
    </main>
  );
}
