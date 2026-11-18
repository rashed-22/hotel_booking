import { Suspense } from "react";
import { LoginForm } from "@/components/AuthForms";
import GuestOnly from "@/components/GuestOnly";

export const metadata = { title: "Log in – BookNSnooze" };

// The form reads ?next from the URL (useSearchParams), so Next.js needs it
// inside <Suspense>.
export default function LoginPage() {
  return (
    <Suspense>
      <GuestOnly path="/login">
        <LoginForm />
      </GuestOnly>
    </Suspense>
  );
}
