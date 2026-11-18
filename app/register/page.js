import { Suspense } from "react";
import { RegisterForm } from "@/components/AuthForms";
import GuestOnly from "@/components/GuestOnly";

export const metadata = { title: "Register – BookNSnooze" };

// The form reads ?next from the URL (useSearchParams), so Next.js needs it
// inside <Suspense>.
export default function RegisterPage() {
  return (
    <Suspense>
      <GuestOnly path="/register">
        <RegisterForm />
      </GuestOnly>
    </Suspense>
  );
}
