import { Suspense } from "react";
import { connection } from "next/server";
import ProfileForm from "@/components/ProfileForm";
import { ProfileSkeleton } from "@/components/Skeleton";
import { requireUserPage } from "@/lib/auth";
import { getActiveCities } from "@/lib/catalog";
import { startOfMonth } from "@/lib/dates";

export const metadata = { title: "My profile – BookNSnooze" };

// FR-AUTH-07: the logged-in user's own profile, read on the server.
async function ProfileContent() {
  await connection(); // the profile changes, so never cache
  const user = await requireUserPage("/account/profile");
  const cities = await getActiveCities(); // choices for the preferred city
  const profile = {
    name: user.name,
    email: user.email,
    preferences: user.preferences,
    // "YYYY-MM-01" of the sign-up month, shown as "Member since November 2026".
    memberSince: user.createdAt ? startOfMonth(new Date(user.createdAt).toISOString().slice(0, 10)) : null,
  };
  return <ProfileForm user={profile} cities={cities} />;
}

export default function ProfilePage() {
  return (
    <main className="page-container flex-1 py-8 sm:py-10">
      <h1 className="animate-slide-up text-3xl font-extrabold tracking-tight sm:text-4xl">My profile</h1>
      <p className="mt-1 mb-6 text-muted">Your details and travel preferences.</p>
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </Suspense>
    </main>
  );
}
