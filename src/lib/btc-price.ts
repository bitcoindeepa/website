/**
 * The BitcoinDeepa price: the one BTC/LKR the app uses for buys, DCA, sells
 * and the wallet. BTC/USD from Ceylon Cash × CeyPay's USDT/LKR, rounded down
 * to cents, served by the backend's public GET /price.
 */
export interface BtcPrice {
  /** LKR per BTC */
  btcLkr: number;
  /** USD per BTC (Ceylon Cash) */
  btcUsd: number;
  /** LKR per USDT (CeyPay), taken as LKR per USD */
  usdtLkr: number;
}

/** This site's proxy for the backend price (same origin, cached) */
export const PRICE_PROXY_URL = "/api/bitcoin-price";

/** The backend's public price, read server-side by the proxy */
export const BACKEND_PRICE_URL = `${(process.env.BITCOINDEEPA_API_URL || "https://api.bitcoindeepa.com").replace(/\/$/, "")}/price`;

/** How long the proxy reuses a price (the backend caches BTC/USD this long) */
export const PRICE_REVALIDATE_SECONDS = 30;

const isPositive = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

/** The price from an unknown JSON body, or null when it isn't one */
export function parseBtcPrice(data: unknown): BtcPrice | null {
  const d = data as Partial<BtcPrice> | null;
  if (!d || !isPositive(d.btcLkr) || !isPositive(d.btcUsd) || !isPositive(d.usdtLkr)) return null;
  return { btcLkr: d.btcLkr, btcUsd: d.btcUsd, usdtLkr: d.usdtLkr };
}

/** Fetch the price through this site's proxy. Throws when it's unavailable. */
export async function fetchBtcPrice(): Promise<BtcPrice> {
  const res = await fetch(PRICE_PROXY_URL, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Price unavailable (${res.status})`);
  const price = parseBtcPrice(await res.json());
  if (!price) throw new Error("Invalid price response");
  return price;
}
