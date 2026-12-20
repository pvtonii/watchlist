/**
 * Matches the Supabase session cookie, including its chunks (".0", ".1"…).
 * Deliberately excludes "…-auth-token-code-verifier", which exists while
 * signing up and does NOT mean the user is signed in.
 */
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

export function isSessionCookie(name: string): boolean {
  return SESSION_COOKIE.test(name);
}

/** Browser only: is there still a session cookie on this device? */
export function hasBrowserSessionCookie(): boolean {
  return document.cookie
    .split(";")
    .some((c) => isSessionCookie(c.split("=")[0].trim()));
}
