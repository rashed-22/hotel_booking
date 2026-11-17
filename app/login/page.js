import { Suspense } from "react";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Log in – BookNSnooze" };

// The form reads ?next from the URL (useSearchParams), so Next.js needs it
// inside <Suspense>.
export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
