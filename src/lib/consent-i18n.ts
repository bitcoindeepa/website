import type { ConsentProviderOptions } from "c15t/next";

// Banner wording. "Essential only" is the reject action: it declines analytics
// and marketing cookies (no GA, no Meta Pixel, no PostHog id on the device).
// PostHog still counts visits without cookies either way, and the description
// says so. Keys left out keep the copy from the consent backend.
export const consentI18n = {
  messages: {
    en: {
      common: {
        acceptAll: "Accept all",
        rejectAll: "Essential only",
        customize: "Choose cookies",
      },
      cookieBanner: {
        title: "A few cookies, your call",
        description:
          "Essential cookies keep the site running. Analytics cookies show us which pages help people learn about Bitcoin, and marketing cookies show which of our ads bring you here. Whatever you choose, we count visits anonymously, without cookies.",
      },
    },
  },
} satisfies ConsentProviderOptions["i18n"];
