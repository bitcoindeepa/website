import type { ConsentProviderOptions } from "c15t/next";

// Banner wording. "Essential only" is the reject action: it declines analytics
// and marketing and keeps only what the site needs to run. Keys left out keep
// the copy from the consent backend.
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
          "Essential cookies keep the site running. Analytics cookies show us which pages help people learn about Bitcoin. Marketing cookies show which of our ads bring you here.",
      },
    },
  },
} satisfies ConsentProviderOptions["i18n"];
