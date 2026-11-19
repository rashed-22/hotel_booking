import { redirectIfLoggedIn } from "@/lib/auth";
import { firstValues } from "@/lib/urls";

/*
 * Wraps /login and /register. A user who is already logged in is sent on to
 * ?next (e.g. the booking page they came from, FR-BOOK-01), or to the home
 * page when there is none. The check is done here on the server (token +
 * database), not in proxy.js, so the page, the Navbar and the API all agree
 * on who is logged in. Render it inside <Suspense> (it reads cookies).
 */
export default async function GuestOnly({ path, searchParams, children }) {
  const { next } = firstValues(await searchParams);
  await redirectIfLoggedIn(path, next);
  return children;
}
