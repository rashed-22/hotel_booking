import { Suspense } from "react";
import { RegisterForm } from "@/components/AuthForms";

export const metadata = { title: "Register – BookNSnooze" };

// The form reads ?next from the URL (useSearchParams), so Next.js needs it
// inside <Suspense>.
export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
