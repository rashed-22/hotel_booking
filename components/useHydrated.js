"use client";

import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

/**
 * False while the page is server-rendered and until React has attached to it
 * in the browser, true afterwards.
 *
 * Why it matters: before hydration a <form> is a plain HTML form. A click or
 * Enter then makes the browser submit it natively (a GET that puts the
 * password in the URL and creates nothing). Forms with secrets keep their
 * submit button disabled until this is true; a disabled default button also
 * blocks submitting with the Enter key.
 * @returns {boolean}
 */
export default function useHydrated() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true, // in the browser, after hydration
    () => false, // on the server and during hydration
  );
}
