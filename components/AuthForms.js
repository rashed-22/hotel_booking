"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import Img from "@/components/Img";
import useApiForm from "@/components/useApiForm";
import useHydrated from "@/components/useHydrated";
import { AUTH_IMAGE_URL } from "@/lib/constants";
import { safeNextPath, withNextParam } from "@/lib/urls";
import {
  validateEmail,
  validateLoginInput,
  validateName,
  validatePassword,
  validateRegisterInput,
} from "@/lib/validators";

/*
 * Login and register forms. Both:
 *  1. check the fields in the browser for quick feedback,
 *  2. POST JSON to the API (which validates everything again),
 *  3. show field errors or a general error from the API response,
 *  4. on success load ?next (or "/") as a new page, so the header is fresh too.
 */

function useAuthForm(endpoint) {
  const next = safeNextPath(useSearchParams().get("next"));

  const form = useApiForm({
    url: endpoint,
    onSuccess: () => {
      // The server has set the HttpOnly cookie. Now load the page the user
      // wanted (FR-BOOK-01) as a NEW page load, not a client-side navigation:
      //  - the client router may still remember "this booking URL redirects
      //    to /login" from before the login, and would reuse that answer;
      //  - router.refresh() would re-render /login itself, and a logged-in
      //    user is sent away from /login.
      // A page load asks the server again with the new cookie, so the booking
      // page and the Navbar (with the user's name) are always fresh.
      // replace(): the Back button does not return to the login form.
      window.location.replace(next);
    },
  });
  return { ...form, next };
}

// Card with a photo panel on wide screens and the form next to it.
function AuthCard({ title, subtitle, footer, children }) {
  return (
    <main className="flex flex-1 bg-gradient-to-br from-primary-soft via-white to-orange-50">
      <div className="page-container flex items-start justify-center py-10 sm:items-center">
        <div className="grid w-full max-w-4xl animate-slide-up overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-2">
          <aside className="relative hidden min-h-[32rem] lg:block">
            <Img src={AUTH_IMAGE_URL} alt="" sizes="448px" priority />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
            <p className="absolute inset-x-0 bottom-0 p-8 text-2xl font-bold leading-snug text-white">
              Compare rooms from many hotels.
              <span className="block text-base font-medium text-white/80">Book the best price in minutes.</span>
            </p>
          </aside>
          <div className="p-6 sm:p-10">
            <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
            <p className="mt-1 text-muted">{subtitle}</p>
            {children}
            <p className="mt-6 text-center text-sm text-muted">{footer}</p>
          </div>
        </div>
      </div>
    </main>
  );
}

function SwitchLink({ href, children }) {
  return (
    <Link href={href} className="font-semibold text-primary hover:underline">
      {children}
    </Link>
  );
}

export function LoginForm() {
  const { next, fieldErrors, formError, submitting, submit } = useAuthForm("/api/auth/login");
  const hydrated = useHydrated();

  function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values = { email: formData.get("email"), password: formData.get("password") };
    submit(values, validateLoginInput(values).errors);
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to book and manage your stays."
      footer={
        <>
          No account yet? <SwitchLink href={withNextParam("/register", next)}>Register</SwitchLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} method="post" noValidate className="mt-6 space-y-4">
        <Alert message={formError} />
        <FormField id="email" label="Email" type="email" autoComplete="email" required error={fieldErrors.email} />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          error={fieldErrors.password}
        />
        <Button type="submit" loading={submitting} disabled={!hydrated} className="w-full">
          {submitting ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </AuthCard>
  );
}

export function RegisterForm() {
  const { next, fieldErrors, formError, submitting, submit } = useAuthForm("/api/auth/register");
  const hydrated = useHydrated();

  function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    };

    // Same rules as the server (lib/validators.js), so most mistakes are
    // shown without a round trip.
    submit(values, validateRegisterInput(values).errors);
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account? <SwitchLink href={withNextParam("/login", next)}>Log in</SwitchLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} method="post" noValidate className="mt-6 space-y-4">
        <Alert message={formError} />
        <FormField id="name" label="Name" type="text" autoComplete="name" required error={fieldErrors.name} />
        <FormField id="email" label="Email" type="email" autoComplete="email" required error={fieldErrors.email} />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least 8 characters, with at least one letter and one digit."
          error={fieldErrors.password}
        />
        <Button type="submit" loading={submitting} disabled={!hydrated} className="w-full">
          {submitting ? "Creating account…" : "Register"}
        </Button>
      </form>
    </AuthCard>
  );
}
