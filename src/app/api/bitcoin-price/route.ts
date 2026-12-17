import { NextResponse } from "next/server";
import { BACKEND_PRICE_URL, PRICE_REVALIDATE_SECONDS, parseBtcPrice } from "@/src/lib/btc-price";

/**
 * The BitcoinDeepa price ({ btcLkr, btcUsd, usdtLkr }) from the backend's
 * public GET /price, cached for PRICE_REVALIDATE_SECONDS. 503 while it is
 * unavailable, so the converter and ticker show that instead of a wrong price.
 */
export async function GET() {
  try {
    const response = await fetch(BACKEND_PRICE_URL, {
      headers: { Accept: "application/json" },
      next: { revalidate: PRICE_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Backend price: HTTP ${response.status}`);

    const price = parseBtcPrice(await response.json());
    if (!price) throw new Error("Backend price: invalid response");

    return NextResponse.json(price, {
      headers: { "Cache-Control": `public, max-age=${PRICE_REVALIDATE_SECONDS}` },
    });
  } catch (error) {
    console.error("Bitcoin price:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Bitcoin price is unavailable right now" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
