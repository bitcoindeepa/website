import type { Script } from "c15t";
import { gtag } from "@c15t/integrations/google-tag";
import { metaPixel } from "@c15t/integrations/meta-pixel";
import { posthog } from "@c15t/integrations/posthog";
import { FB_PIXEL_ID, setMarketingAllowed } from "./facebook-pixel";
import { setMeasurementAllowed } from "./ga";

// Google Analytics 4 measurement ID (G-XXXXXXXXXX). Unset = no GA4 at all:
// no script, and no Analytics switch in the preferences dialog.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

// PostHog project token (phc_…), a public client key. Unset = no PostHog.
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();

// Third-party scripts, each loaded only once its consent category is allowed.
export const consentScripts: Script[] = [
  // Marketing: loads fbevents.js and sends the PageView after consent.
  metaPixel({ pixelId: FB_PIXEL_ID }),
  // No script of its own: keeps fbEvent() (Lead, Purchase, …) in step with the
  // marketing permission, so custom events stop after a visitor withdraws it
  // even though window.fbq still exists until the reload.
  {
    id: "meta-pixel-events-guard",
    category: "marketing",
    callbackOnly: true,
    alwaysLoad: true,
    onBeforeLoad: ({ hasConsent }) => setMarketingAllowed(hasConsent),
    onConsentChange: ({ hasConsent }) => setMarketingAllowed(hasConsent),
  },
  // Measurement: gtag.js loads only after Analytics consent, and nothing goes
  // to Google before then. c15t sends the Consent Mode v2 default and updates.
  // The GA property is shared by the group's products, each with its own
  // stream. `product` follows the group's tag spec, but gtag.js does not send
  // config parameters with its automatic events (checked December 2026), so
  // reports should split products by stream, or a "Modify events" rule on the
  // stream should add it. Website URLs carry no personal data, so GA gets
  // them as they are.
  ...(GA_MEASUREMENT_ID
    ? [
        gtag({
          id: GA_MEASUREMENT_ID,
          category: "measurement",
          loadMode: "after-consent",
          config: { product: "bitcoin_deepa" },
        }),
        // No script of its own: lets GaPageViews report in-site navigation
        // only while Analytics is allowed (lib/ga.ts).
        {
          id: "ga-page-views-guard",
          category: "measurement",
          callbackOnly: true,
          alwaysLoad: true,
          onBeforeLoad: ({ hasConsent }) => setMeasurementAllowed(hasConsent),
          onConsentChange: ({ hasConsent }) => setMeasurementAllowed(hasConsent),
        } satisfies Script,
      ]
    : []),
  // Measurement: PostHog loads for everyone but stays cookieless (no cookies,
  // no localStorage, anonymous daily counts) until Analytics is allowed, then
  // switches to persistent IDs. The project is on PostHog US Cloud.
  ...(POSTHOG_KEY ? [posthog({ id: POSTHOG_KEY, region: "us" })] : []),
];
