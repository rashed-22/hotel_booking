import { Suspense } from "react";
import { LoginForm } from "@/components/AuthForms";
import GuestOnly from "@/components/GuestOnly";

export const metadata = { title: "Log in – BookNSnooze" };

// The form reads ?next from the URL (useSearchParams), so Next.js needs it
// inside <Suspense>.
export default function LoginPage({ searchParams }) {
  return (
    <Suspense>
      <GuestOnly path="/login" searchParams={searchParams}>
        <LoginForm />
      </GuestOnly>
    </Suspense>
  );
}
