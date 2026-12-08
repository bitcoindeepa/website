"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { RollingNumber } from "./ui/rolling-number";
import { RotateCw } from "lucide-react";
import { useSatsConverterSync } from "../hooks/use-sats-converter-sync";
import { useRollUp } from "../hooks/use-roll-up";
import { cleanAmount } from "../lib/calculator";
import { cn } from "../lib/utils";

import { ConverterInput } from "./sats-converter/converter-input";
import { InfoSection } from "./sats-converter/info-section";

type FieldKey = "sats" | "usd" | "btc" | "lkr";

/** Rupee symbol, as in the app */
const LKR_SYMBOL = "රු.";

/** Quick amounts in rupees, the app calculator's presets */
const LKR_PRESETS = [1_000, 5_000, 10_000, 25_000];

/** The amount the converter opens on, like the app */
const INITIAL_LKR = 10_000;

/** "14:05", as the app shows when the price was updated */
const formatTime = (ms: number) =>
  new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

type Format = Intl.NumberFormatOptions;

// Always the same number of decimals, so the rate keeps its skeleton's width
const rateFormat = (n: number): Format =>
  n >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };

/** How each field's rolling number is drawn when not being typed in: the same shape as the formatted input */
const FIAT_FORMAT: Format = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const BTC_FORMAT: Format = { minimumFractionDigits: 4, maximumFractionDigits: 8 };
const SATS_FORMAT: Format = { maximumFractionDigits: 0 };

const formatSatsValue = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return "0";
  }

  return Math.round(value).toLocaleString("en-US");
};

const formatTwoDecimals = (value: number) => {
  if (!Number.isFinite(value) || value === 0) {
    return "0.00";
  }

  if (Math.abs(value) < 0.000001) {
    return value.toExponential(2);
  }

  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const formatBtcValue = (value: number) => {
  if (!Number.isFinite(value) || value === 0) {
    return "0.0000";
  }

  return value.toLocaleString("en-US", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 8,
  });
};

export default function SatsConverter() {
  const {
    setSats,
    setFromUsd,
    setFromLkr,
    setFromBtc,
    result,
    input,
    rates,
    updatedAt,
    retry,
    isRetrying,
    isReady,
  } =
    useSatsConverterSync({ amount: INITIAL_LKR, unit: "lkr" });

  const [activeField, setActiveField] = useState<FieldKey | null>(null);
  // Only the rupee amount is known before the price loads; the rest show shimmering digits
  const [inputs, setInputs] = useState(() => ({
    lkr: formatTwoDecimals(INITIAL_LKR),
    usd: "",
    btc: "",
    sats: "",
  }));

  useEffect(() => {
    if (!rates) {
      return;
    }

    setInputs((prev) => ({
      sats: activeField === "sats" ? prev.sats : formatSatsValue(result.sats),
      usd: activeField === "usd" ? prev.usd : formatTwoDecimals(result.usd),
      btc: activeField === "btc" ? prev.btc : formatBtcValue(result.btc),
      lkr: activeField === "lkr" ? prev.lkr : formatTwoDecimals(result.lkr),
    }));
  }, [result, activeField, rates]);

  const handleFieldFocus = (field: FieldKey) => () => {
    setActiveField(field);
    setInputs((prev) => ({
      ...prev,
      [field]: cleanAmount(prev[field], field),
    }));
  };

  const handleFieldBlur = (field: FieldKey) => () => {
    setActiveField(null);

    setInputs((prev) => ({
      ...prev,
      [field]: (() => {
        if (!rates) {
          return prev[field];
        }

        switch (field) {
          case "sats":
            return formatSatsValue(result.sats);
          case "usd":
            return formatTwoDecimals(result.usd);
          case "btc":
            return formatBtcValue(result.btc);
          case "lkr":
            return formatTwoDecimals(result.lkr);
          default:
            return prev[field];
        }
      })(),
    }));
  };

  const handleSatsChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Same limits as the app: the unit's decimals, at most 15 whole digits (16 for sats)
    const sanitized = cleanAmount(event.target.value, "sats");
    setInputs((prev) => ({
      ...prev,
      sats: sanitized,
    }));

    const numericValue = sanitized === "" ? 0 : Number.parseInt(sanitized, 10);
    setSats(numericValue);
  };

  const handleUsdChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Same limits as the app: the unit's decimals, at most 15 whole digits (16 for sats)
    const sanitized = cleanAmount(event.target.value, "usd");
    setInputs((prev) => ({
      ...prev,
      usd: sanitized,
    }));

    const numericValue =
      sanitized === "" || sanitized === "." ? 0 : Number.parseFloat(sanitized);
    if (Number.isFinite(numericValue)) {
      setFromUsd(numericValue);
    }
  };

  const handleBtcChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Same limits as the app: the unit's decimals, at most 15 whole digits (16 for sats)
    const sanitized = cleanAmount(event.target.value, "btc");
    setInputs((prev) => ({
      ...prev,
      btc: sanitized,
    }));

    const numericValue =
      sanitized === "" || sanitized === "." ? 0 : Number.parseFloat(sanitized);
    if (Number.isFinite(numericValue)) {
      setFromBtc(numericValue);
    }
  };

  const handleLkrChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Same limits as the app: the unit's decimals, at most 15 whole digits (16 for sats)
    const sanitized = cleanAmount(event.target.value, "lkr");
    setInputs((prev) => ({
      ...prev,
      lkr: sanitized,
    }));

    const numericValue =
      sanitized === "" || sanitized === "." ? 0 : Number.parseFloat(sanitized);
    if (Number.isFinite(numericValue)) {
      setFromLkr(numericValue);
    }
  };

  const secondaryFieldsDisabled =
    !isReady || result.isLoading || result.hasError;

  const applyPreset = (lkr: number) => {
    setActiveField(null);
    setInputs((prev) => ({ ...prev, lkr: formatTwoDecimals(lkr) }));
    setFromLkr(lkr);
  };

  // Waiting for the first price: shimmering digits stand in for the values
  const ratesLoading = !rates && !result.hasError;
  // Rolling digits only once there is a price to roll to
  const flow = (value: number, format: Format) => (rates ? { value, format } : undefined);
  const unavailable = result.hasError ? "Unavailable" : undefined;

  return (
    <section className="relative isolate overflow-x-clip">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-130 bg-radial-[ellipse_at_top] from-bitcoin/10 via-transparent to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6 md:pt-40 lg:px-8 lg:pb-32">
        {/* Short title and one line under it, then straight to the converter */}
        <header className="mx-auto max-w-2xl text-center">
          <h1 className="type-h1 text-white">Sats to rupees</h1>
          <p className="mt-3 type-lede text-zinc-400">
            Convert sats, bitcoin, US dollars and rupees at live rates.
          </p>
        </header>

        <div className="mx-auto mt-10 max-w-140 md:mt-12">
          {/* Converter */}
          <div className="rounded-xl bg-zinc-900 p-2">
            {/* Same order as the app's calculator: rupees first, sats last */}
            <div className="space-y-2">
              <ConverterInput
                id="conv-lkr"
                value={inputs.lkr}
                onChange={handleLkrChange}
                onFocus={handleFieldFocus("lkr")}
                onBlur={handleFieldBlur("lkr")}
                unit={LKR_SYMBOL}
                name="Sri Lankan rupees"
                iconSrc="/images/icons/s_lkr.webp"
                inputMode="decimal"
                placeholder="0.00"
                flow={flow(result.lkr, FIAT_FORMAT)}
              />
              <ConverterInput
                id="conv-usd"
                value={inputs.usd}
                onChange={handleUsdChange}
                onFocus={handleFieldFocus("usd")}
                onBlur={handleFieldBlur("usd")}
                unit="USD"
                name="US dollars"
                iconSrc="/images/icons/s_usd.webp"
                inputMode="decimal"
                placeholder={unavailable ?? "0.00"}
                disabled={secondaryFieldsDisabled}
                skeleton={ratesLoading ? "00.00" : undefined}
                flow={flow(result.usd, FIAT_FORMAT)}
              />
              <ConverterInput
                id="conv-btc"
                value={inputs.btc}
                onChange={handleBtcChange}
                onFocus={handleFieldFocus("btc")}
                onBlur={handleFieldBlur("btc")}
                unit="BTC"
                name="Bitcoin"
                iconSrc="/images/icons/s_btc.webp"
                inputMode="decimal"
                placeholder={unavailable ?? "0.0000"}
                disabled={secondaryFieldsDisabled}
                skeleton={ratesLoading ? "0.00000000" : undefined}
                flow={flow(result.btc, BTC_FORMAT)}
              />
              <ConverterInput
                id="conv-sats"
                value={inputs.sats}
                onChange={handleSatsChange}
                onFocus={handleFieldFocus("sats")}
                onBlur={handleFieldBlur("sats")}
                unit="SATS"
                name="Satoshis"
                iconSrc="/images/icons/s_sats.webp"
                inputMode="numeric"
                placeholder={unavailable ?? "0"}
                disabled={secondaryFieldsDisabled}
                skeleton={ratesLoading ? "00,000" : undefined}
                flow={flow(result.sats, SATS_FORMAT)}
              />
            </div>
            {/* An even row of four (2×2 on the narrowest phones): no label to push the buttons onto another line */}
            <div role="group" aria-label="Quick amounts" className="mt-2 grid grid-cols-2 gap-2 min-[360px]:grid-cols-4">
              {LKR_PRESETS.map((lkr) => {
                const active = input.unit === "lkr" && input.amount === lkr;
                return (
                  <button
                    key={lkr}
                    type="button"
                    onClick={() => applyPreset(lkr)}
                    aria-pressed={active}
                    className={cn(
                      // Small chip, with its tap area stretched to 40px tall by an invisible ::before
                      "relative flex h-8 items-center justify-center rounded-md px-1 text-[13px] font-medium whitespace-nowrap tabular-nums transition-colors before:absolute before:inset-x-0 before:-inset-y-1",
                      active ? "bg-bitcoin text-black" : "bg-zinc-800 text-zinc-300 hover:text-white",
                    )}
                  >
                    {LKR_SYMBOL} {lkr.toLocaleString("en-US")}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live rates, under the converter */}
          <div className="mt-4 flex flex-wrap justify-center gap-2" aria-live="polite">
            <span className="flex h-8 items-center gap-1 rounded-md bg-zinc-900 px-3 text-sm text-zinc-300 tabular-nums">
              1 BTC ≈ {LKR_SYMBOL}
              <RateValue value={rates?.btcLkr ?? null} skeleton="00,000,000" failed={result.hasError} />
            </span>
            <span className="flex h-8 items-center gap-1 rounded-md bg-zinc-900 px-3 text-sm text-zinc-300 tabular-nums">
              1 USD ≈ {LKR_SYMBOL}
              <RateValue value={rates?.usdtLkr ?? null} skeleton="000.00" failed={result.hasError} />
            </span>
            <span className="flex h-8 items-center gap-2 rounded-md bg-zinc-900 px-3 text-sm text-zinc-400">
              <span
                className={cn(
                  "size-2 rounded-full",
                  result.hasError ? "bg-red-500" : rates ? "bg-emerald-500" : "animate-pulse bg-zinc-500",
                )}
              />
              {result.hasError ? "Rates unavailable" : "Live"}
            </span>
            {/* Only when the price failed to load, like the app's "Try again" */}
            {result.hasError && (
              <button
                type="button"
                onClick={retry}
                disabled={isRetrying}
                className="flex h-8 items-center gap-1.5 rounded-md bg-zinc-800 px-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60"
              >
                <RotateCw
                  aria-hidden
                  className={cn("size-3.5", isRetrying && "animate-spin motion-reduce:animate-none")}
                />
                {isRetrying ? "Trying…" : "Try again"}
              </button>
            )}
          </div>

          {/* The app calculator's note under its rates. Its line is kept while the price
              loads (just hidden), so nothing below moves when it appears. */}
          <p
            className={cn(
              "mt-3 text-center text-xs text-zinc-500 tabular-nums",
              !rates && "invisible",
            )}
          >
            Our buy price, before fees
            {updatedAt ? ` · updated ${formatTime(updatedAt)}` : ""}. Updates automatically.
          </p>
        </div>

        <div className="mt-24 md:mt-32">
          <InfoSection rates={rates} />
        </div>
      </div>
    </section>
  );
}

/** A rate in a chip: shimmering digits in its shape until it loads, then rolling digits, "—" if it can't */
function RateValue({ value, skeleton, failed }: { value: number | null; skeleton: string; failed: boolean }) {
  const zeroed = useRollUp(value !== null);
  if (value !== null) return <RollingNumber value={value} format={rateFormat(value)} zeroed={zeroed} />;
  if (failed) return <span>—</span>;
  return (
    <span
      aria-label="Loading"
      className="bg-linear-to-r from-zinc-600 via-zinc-300 to-zinc-600 bg-size-[200%_100%] bg-clip-text text-transparent animate-shimmer-text motion-reduce:animate-none"
    >
      {skeleton}
    </span>
  );
}
