// Questions about sats and the converter. Plain text, so the page can also
// publish them as FAQPage structured data.

export interface SatsFaq {
  question: string;
  answer: string;
  /** Extra links shown under the answer on the page */
  links?: { label: string; href: string }[];
}

export const SATS_FAQ: SatsFaq[] = [
  {
    question: "What are sats?",
    answer:
      "Sats, short for satoshis, are the smallest unit of bitcoin. One bitcoin is 100,000,000 sats, so 1 sat is 0.00000001 BTC.",
  },
  {
    question: "How does this sats converter work?",
    answer:
      "Type an amount in any box and the others follow. It uses Bitcoin Deepa's live buy price, before fees: Ceylon Cash's BTC/USD price times CeyPay's USDT/LKR rate, refreshed every 30 seconds. Sats round down to whole sats; rupees and dollars round to cents.",
    links: [
      { label: "BTC/LKR", href: "https://api.bitcoindeepa.com/price" },
      { label: "BTC/USD", href: "https://fx.ceyloncash.com/currency/BTC" },
    ],
  },
  {
    question: "Why are they called sats?",
    answer: "They're named after Satoshi Nakamoto, the pseudonymous creator of Bitcoin.",
  },
  {
    question: "Why use sats instead of whole bitcoin?",
    answer:
      "Everyday amounts are a small fraction of a bitcoin. 10,000 sats is easier to read, compare and say than 0.0001 BTC.",
  },
  {
    question: "Why is the dollar rate different from my bank's?",
    answer:
      "Dollars here use CeyPay's USDT/LKR rate, the rate Bitcoin Deepa's price is built on, not a bank's exchange rate. So 1 USD can be a few rupees off what your bank shows.",
  },
];
