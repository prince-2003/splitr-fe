/*
 * Invite and sign-in links carry their secrets after "#", which the browser never sends to a
 * server, so they stay out of access logs. Links made earlier use "?" and still work.
 */

/** Params that mark an invite / sign-in link rather than a plain page URL. */
export const LINK_PARAMS = ["secret", "claim", "link", "accountLink"] as const;

const hasSecret = (params: URLSearchParams) => LINK_PARAMS.some((p) => params.has(p));

export function linkParams(url: URL): URLSearchParams {
  const fragment = new URLSearchParams(url.hash.slice(1));
  return hasSecret(fragment) ? fragment : url.searchParams;
}

/** Moves a "#" link into the query, locally, so the rest of the app reads one place. */
export function adoptHashLink(): void {
  const fragment = window.location.hash.slice(1);
  if (!hasSecret(new URLSearchParams(fragment))) return;
  window.history.replaceState(window.history.state, "", `${window.location.pathname}?${fragment}`);
}
