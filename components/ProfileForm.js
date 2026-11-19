"use client";

import { useRouter } from "next/navigation";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";
import useApiForm from "@/components/useApiForm";
import useFormValues from "@/components/useFormValues";
import useHydrated from "@/components/useHydrated";
import { describeBudget, formatMonthTitle } from "@/lib/format";
import { parseOptionalNumber, validateProfileInput } from "@/lib/validators";

/*
 * /account/profile (FR-AUTH-07): edit the name and the saved preferences
 * (budget per night and preferred city). The card on the left shows what is
 * SAVED; it updates after a successful save, when router.refresh() reloads
 * the server data (and the name in the navbar).
 */

// Inputs hold text. A saved city that no longer has an active hotel cannot be
// chosen again, so it starts as "No preference".
function toFormValues({ name, preferences }, cities) {
  return {
    name,
    minBudget: String(preferences.minBudget ?? ""),
    maxBudget: String(preferences.maxBudget ?? ""),
    city: cities.includes(preferences.city) ? preferences.city : "",
  };
}

function toRequestBody(values) {
  return {
    name: values.name,
    preferences: {
      minBudget: parseOptionalNumber(values.minBudget),
      maxBudget: parseOptionalNumber(values.maxBudget),
      city: values.city || null,
    },
  };
}

function SavedValue({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Icon name={icon} className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
        {/* key: the value fades in again when a save changes it */}
        <dd key={value} className="animate-fade-in font-semibold">
          {value}
        </dd>
      </div>
    </div>
  );
}

function ProfileCard({ user }) {
  const { minBudget, maxBudget, city } = user.preferences;
  return (
    <aside className="animate-slide-up overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-line lg:sticky lg:top-24">
      <div className="h-24 bg-gradient-to-br from-primary via-primary-dark to-ink" />
      <div className="-mt-10 px-6 pb-6">
        <span
          aria-hidden="true"
          className="flex h-20 w-20 items-center justify-center rounded-full bg-accent text-3xl font-extrabold text-ink shadow-lg ring-4 ring-white"
        >
          {user.name.charAt(0).toUpperCase()}
        </span>
        <p className="mt-3 truncate text-xl font-bold">{user.name}</p>
        <p className="text-sm wrap-anywhere text-muted">{user.email}</p>
        {user.memberSince && (
          <p className="mt-1 text-xs text-muted">Member since {formatMonthTitle(user.memberSince)}</p>
        )}
        <dl className="mt-5 space-y-4 border-t border-line pt-5">
          <SavedValue icon="map-pin" label="Preferred city" value={city || "Any city"} />
          <SavedValue icon="tag" label="Budget" value={describeBudget(minBudget, maxBudget)} />
        </dl>
      </div>
    </aside>
  );
}

function FormSection({ title, text, children }) {
  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 shadow-md ring-1 ring-line sm:p-6">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-sm text-muted">{text}</p>
      </div>
      {children}
    </section>
  );
}

export default function ProfileForm({ user, cities }) {
  const router = useRouter();
  const toast = useToast();
  const hydrated = useHydrated();
  const [values, onChange] = useFormValues(() => toFormValues(user, cities));

  const { fieldErrors, formError, submitting, submit } = useApiForm({
    url: "/api/account/profile",
    method: "PATCH",
    stayOnPage: true,
    onSuccess: () => {
      toast.success("Profile saved.");
      router.refresh(); // new name in the navbar and the card
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    const body = toRequestBody(values);
    // Same rules as the server (lib/validators.js); the server checks again.
    submit(body, validateProfileInput(body, cities).errors);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
      <ProfileCard user={user} />

      <form
        onSubmit={handleSubmit}
        method="post"
        noValidate
        className="animate-slide-up space-y-6 [animation-delay:100ms]"
      >
        <Alert message={formError} />

        <FormSection title="Personal details" text="Your email is used to log in and cannot be changed here.">
          <FormField
            id="name"
            label="Name"
            autoComplete="name"
            required
            value={values.name}
            onChange={onChange("name")}
            error={fieldErrors.name}
          />
        </FormSection>

        <FormSection
          title="Travel preferences"
          text="Optional. Saved to your account, so they are here on your next visit."
        >
          <FormField
            as="select"
            id="city"
            label="Preferred city"
            value={values.city}
            onChange={onChange("city")}
            error={fieldErrors.city}
          >
            <option value="">No preference</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="minBudget"
              label="Minimum budget per night (EUR)"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="No minimum"
              value={values.minBudget}
              onChange={onChange("minBudget")}
              error={fieldErrors.minBudget}
            />
            <FormField
              id="maxBudget"
              label="Maximum budget per night (EUR)"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="No maximum"
              value={values.maxBudget}
              onChange={onChange("maxBudget")}
              error={fieldErrors.maxBudget}
            />
          </div>
        </FormSection>

        <Button type="submit" loading={submitting} disabled={!hydrated} className="w-full sm:w-auto">
          {submitting ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
