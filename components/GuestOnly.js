import { redirectIfLoggedIn } from "@/lib/auth";

/*
 * Wraps /login and /register. Logged-in users are sent to the home page; the
 * check is done here on the server (token + database), not in proxy.js, so
 * the page, the Navbar and the API all agree on who is logged in.
 * Render it inside <Suspense> (it reads cookies).
 */
export default async function GuestOnly({ path, children }) {
  await redirectIfLoggedIn(path);
  return children;
}
