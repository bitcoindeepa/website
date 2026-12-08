import SatsConverter from "@/src/components/sats-converter";
import { SATS_FAQ } from "@/src/components/sats-converter/faq-data";
import type { Metadata } from "next";
import { JsonLd } from "@/src/components/seo/json-ld";
import { pageMetadata } from "@/src/lib/seo";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/src/lib/site";

const PATH = "/sats-converter";
const NAME = "Sats Converter: Sats to LKR & USD";
const DESCRIPTION =
  "Convert satoshis (sats) to Sri Lankan Rupees (LKR), US Dollars (USD) and Bitcoin (BTC) at Bitcoin Deepa's live price. Free and simple, with common amounts in sats.";

export const metadata: Metadata = pageMetadata({
  title: NAME,
  description: DESCRIPTION,
  path: PATH,
  keywords: [
    "sats converter",
    "sats to LKR",
    "satoshi to LKR",
    "satoshi to USD",
    "BTC to LKR",
    "bitcoin price Sri Lanka",
    "satoshi converter",
    "bitcoin unit converter",
  ],
});

export default function ConverterPage() {
  return (
    <main className="min-h-screen bg-black">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: NAME,
          url: absoluteUrl(PATH),
          description: DESCRIPTION,
          applicationCategory: "FinanceApplication",
          operatingSystem: "Any",
          browserRequirements: "Requires JavaScript",
          inLanguage: "en-LK",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "LKR" },
          publisher: { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME },
        }}
      />
      {/* The same questions as the FAQ on the page */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: SATS_FAQ.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }}
      />
      <SatsConverter />
    </main>
  );
}
