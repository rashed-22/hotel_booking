"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import FormField from "@/components/FormField";
import {
  safeNextPath,
  validateEmail,
  validateName,
  validatePassword,
} from "@/lib/validators";

/*
 * Login and register forms. Both:
 *  1. check the fields in the browser for quick feedback,
 *  2. POST JSON to the API (which validates everything again),
 *  3. show field errors or a general error from the API response,
 *  4. on success go to ?next (or "/") and refresh the header.
 */

function useAuthSubmit(endpoint) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(values, clientErrors) {
    setFormError("");
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (res.ok) {
        // The server has set the HttpOnly cookie. Go on to the page the user
        // wanted, and refresh so the Navbar shows their name.
        router.replace(next);
        router.refresh();
        return; // keep the button in its loading state while we navigate
      }

      const data = await res.json().catch(() => null);
      setFieldErrors(data?.error?.fields ?? {});
      setFormError(data?.error?.message ?? "Something went wrong. Please try again.");
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setLoading(false);
  }

  return { next, fieldErrors, formError, loading, submit };
}

function FormCard({ title, children, footer }) {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 p-6 shadow-sm dark:border-zinc-800">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {children}
        <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">{footer}</p>
      </div>
    </main>
  );
}

function FormError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
      {message}
    </p>
  );
}

function SubmitButton({ loading, children, loadingText }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? loadingText : children}
    </button>
  );
}

// Keep ?next when switching between login and register.
function withNext(path, next) {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}

export function LoginForm() {
  const { next, fieldErrors, formError, loading, submit } = useAuthSubmit("/api/auth/login");

  function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = { email: form.get("email"), password: form.get("password") };

    const errors = {};
    if (!values.email.trim()) errors.email = "Email is required.";
    if (!values.password) errors.password = "Password is required.";
    submit(values, errors);
  }

  return (
    <FormCard
      title="Log in"
      footer={
        <>
          No account yet?{" "}
          <Link href={withNext("/register", next)} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
            Register
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormError message={formError} />
        <FormField id="email" label="Email" type="email" autoComplete="email" required error={fieldErrors.email} />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          error={fieldErrors.password}
        />
        <SubmitButton loading={loading} loadingText="Logging in…">
          Log in
        </SubmitButton>
      </form>
    </FormCard>
  );
}

export function RegisterForm() {
  const { next, fieldErrors, formError, loading, submit } = useAuthSubmit("/api/auth/register");

  function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = {
      name: form.get("name"),
      email: form.get("email"),
      password: form.get("password"),
    };

    // Same rules as the server (lib/validators.js), so most mistakes are
    // shown without a round trip.
    const errors = {};
    const nameError = validateName(values.name);
    const emailError = validateEmail(values.email);
    const passwordError = validatePassword(values.password);
    if (nameError) errors.name = nameError;
    if (emailError) errors.email = emailError;
    if (passwordError) errors.password = passwordError;
    submit(values, errors);
  }

  return (
    <FormCard
      title="Create an account"
      footer={
        <>
          Already have an account?{" "}
          <Link href={withNext("/login", next)} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormError message={formError} />
        <FormField id="name" label="Name" type="text" autoComplete="name" required maxLength={100} error={fieldErrors.name} />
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
        <SubmitButton loading={loading} loadingText="Creating account…">
          Register
        </SubmitButton>
      </form>
    </FormCard>
  );
}
