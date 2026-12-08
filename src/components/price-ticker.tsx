"use client";

import { useEffect, useState } from "react";
import { cn } from "@/src/lib/utils";
import { fetchBtcPrice, PRICE_REVALIDATE_SECONDS } from "@/src/lib/btc-price";
import { useRollUp } from "@/src/hooks/use-roll-up";
import { RollingNumber } from "./ui/rolling-number";

interface PriceTickerProps {
  className?: string;
  refreshInterval?: number; // Optional refresh interval in milliseconds
}

interface BitcoinPrice {
  price: number;
  lastUpdated: number; // Timestamp when the price was last updated
}

// New key: prices cached under the old one ("bitcoin_price_lkr") came from
// another source and must not be shown.
const CACHE_KEY = "btc_lkr_price";
// Same freshness as the converter (and the proxy), so the two never disagree on one page
const CACHE_DURATION = PRICE_REVALIDATE_SECONDS * 1000;

export default function PriceTicker({
  className,
  refreshInterval,
}: PriceTickerProps) {
  const [price, setPrice] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Rolls up from 0 when the price first arrives, then rolls to each refresh
  const shown = !error && price ? price : undefined;
  const zeroed = useRollUp(shown !== undefined);

  const fetchPrice = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Check if there's a cached price and it's still valid
      const cachedData = localStorage.getItem(CACHE_KEY);

      if (cachedData) {
        const parsedData: BitcoinPrice = JSON.parse(cachedData);
        const isExpired = Date.now() - parsedData.lastUpdated > CACHE_DURATION;

        if (!isExpired) {
          setPrice(parsedData.price);
          setIsLoading(false);
          return;
        }
      }

      // Cache is expired or doesn't exist: the BitcoinDeepa price via our proxy
      const { btcLkr: currentPrice } = await fetchBtcPrice();

      // Update state and cache the new price
      setPrice(currentPrice);
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          price: currentPrice,
          lastUpdated: Date.now(),
        }),
      );
    } catch (e) {
      console.error("Failed to fetch Bitcoin price:", e);
      setError("Failed to load price");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Fetch price on component mount
    fetchPrice();

    // Set up refresh interval if provided
    if (refreshInterval && refreshInterval > 0) {
      const interval = setInterval(fetchPrice, refreshInterval);
      return () => clearInterval(interval);
    }

    return undefined;
  }, [refreshInterval]);

  return (
    <div
      className={cn(
        "bg-zinc-800 text-white text-sm font-sans px-4 py-2 rounded-xl flex items-center justify-center",
        className,
      )}
    >
      {isLoading && price === null ? (
        <span className="font-medium whitespace-nowrap flex items-center">
          1 BTC ≈ රු.{" "}
          <span className="ml-1 relative">
            <span className="bg-linear-to-r from-gray-500 via-white to-gray-500 bg-size-[200%_100%] animate-shimmer-text bg-clip-text text-transparent">
              00,000,000
            </span>
          </span>
        </span>
      ) : error ? (
        <span className="font-medium whitespace-nowrap">1 BTC ≈ රු. --</span>
      ) : (
        <span className="font-medium whitespace-nowrap tabular-nums">
          1 BTC ≈ රු.{" "}
          {shown !== undefined ? (
            <RollingNumber value={shown} format={{ maximumFractionDigits: 0 }} zeroed={zeroed} className="align-top" />
          ) : (
            "--"
          )}
        </span>
      )}
    </div>
  );
}
