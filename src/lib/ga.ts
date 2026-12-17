/*
 * Google Analytics page views for navigation inside the site.
 *
 * gtag.js itself is loaded by c15t (consent-scripts.ts) and reports the page a
 * visitor lands on. The GA stream is shared with the app, and its "Page changes
 * based on browser history events" setting is off (the app's addresses carry
 * personal data), so every later page has to be reported from here.
 */

// window.gtag is declared by @c15t/integrations/google-tag. It exists only once
// c15t has set up GA, hence the typeof check below.

/** The group's product tag. GA drops it from `config`, so each event carries it. */
const PRODUCT = "bitcoin_deepa";

// Kept in step with the Analytics permission by consent-scripts.ts. Without it,
// page views queued before consent would be sent once gtag.js loads.
let measurementAllowed = false;
let everAllowed = false;
let last = "";

export function setMeasurementAllowed(allowed: boolean) {
  const granted = allowed && !measurementAllowed;
  measurementAllowed = allowed;
  if (!granted || typeof window === "undefined") return;
  if (!everAllowed) {
    // First grant: gtag.js reports the page it loads on; later page views count from here.
    everAllowed = true;
    last = window.location.href;
    return;
  }
  // Allowed again after a revoke: c15t keeps gtag.js and doesn't send `config`
  // again, so report this page ourselves, after c15t's consent update is queued.
  // Its referrer is the last page GA saw before the revoke.
  setTimeout(() => send(window.location.href, last), 0);
}

function send(url: string, referrer: string) {
  if (!measurementAllowed || typeof window.gtag !== "function") return;
  window.gtag("set", { page_location: url, page_referrer: referrer, page_title: document.title });
  window.gtag("event", "page_view", { product: PRODUCT });
  last = url;
}

/** The address a page view is waiting to be sent for. */
let pending = "";

/**
 * A new page was shown in the site. Next.js puts the new page's <title> in a
 * moment after the route changes, so wait for it (at most a second): the page
 * view would otherwise go out with an empty or the previous title.
 */
export function gaPageView() {
  const url = window.location.href;
  if (url === last || url === pending) return;
  pending = url;
  let tries = 0;
  const attempt = () => {
    // Moved on before the title came: that newer page sends its own view.
    if (pending !== url || window.location.href !== url) return;
    if (!document.title && tries++ < 20) {
      setTimeout(attempt, 50);
      return;
    }
    pending = "";
    send(url, last);
  };
  setTimeout(attempt, 0);
}
