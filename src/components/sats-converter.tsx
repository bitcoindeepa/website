"use client";

import type React from "react";
import { useState, useEffect } from "react";
import NumberFlow, { type Format } from "@number-flow/react";
import { useSatsConverterSync } from "../hooks/use-sats-converter-sync";
import { useRollUp } from "../hooks/use-roll-up";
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

const rateFormat = (n: number): Format => ({ maximumFractionDigits: n >= 1000 ? 0 : 2 });

/** How NumberFlow draws each field once it settles: the same shape as the formatted input */
const FIAT_FORMAT: Format = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const BTC_FORMAT: Format = { minimumFractionDigits: 4, maximumFractionDigits: 8 };
const SATS_FORMAT: Format = { maximumFractionDigits: 0 };

const sanitizeIntegerInput = (value: string) => value.replace(/[^0-9]/g, "");

const sanitizeDecimalInput = (value: string) => {
  const cleaned = value.replace(/[^0-9.]/g, "");
  if (!cleaned) {
    return "";
  }

  const [integerPart, ...decimalParts] = cleaned.split(".");
  if (decimalParts.length === 0) {
    return integerPart;
  }

  const decimals = decimalParts.join("").replace(/\./g, "");
  if (decimals.length === 0) {
    return `${integerPart}.`;
  }

  return `${integerPart}.${decimals}`;
};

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
  const { setSats, setFromUsd, setFromLkr, setFromBtc, result, input, rates, isReady } =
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
      [field]:
        field === "sats"
          ? sanitizeIntegerInput(prev[field])
          : sanitizeDecimalInput(prev[field]),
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
    const sanitized = sanitizeIntegerInput(event.target.value);
    setInputs((prev) => ({
      ...prev,
      sats: sanitized,
    }));

    const numericValue = sanitized === "" ? 0 : Number.parseInt(sanitized, 10);
    setSats(numericValue);
  };

  const handleUsdChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = sanitizeDecimalInput(event.target.value);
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
    const sanitized = sanitizeDecimalInput(event.target.value);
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
    const sanitized = sanitizeDecimalInput(event.target.value);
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
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-radial-[ellipse_at_top] from-bitcoin/15 via-transparent to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 pt-36 pb-24 sm:px-6 md:pt-44 lg:px-8 lg:pb-32">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:gap-16">
          {/* Intro */}
          <div className="lg:sticky lg:top-32">
            <p className="mb-5 type-eyebrow text-bitcoin">Sats converter</p>
            <h1 className="type-display">
              <span className="block text-white">Sats to rupees,</span>
              <span className="block text-zinc-500">at live rates.</span>
            </h1>
            <p className="mt-6 max-w-xl type-lede text-zinc-300">
              Convert between satoshis, bitcoin, US dollars and Sri Lankan rupees. Type in any field
              and the others update instantly.
            </p>
            <div className="mt-8 flex flex-wrap gap-2" aria-live="polite">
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
            </div>
          </div>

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
            <div className="flex flex-wrap items-center gap-2 px-3 pt-4 pb-3">
              <span className="mr-1 text-sm text-zinc-500">Quick amounts</span>
              {LKR_PRESETS.map((lkr) => {
                const active = input.unit === "lkr" && input.amount === lkr;
                return (
                  <button
                    key={lkr}
                    type="button"
                    onClick={() => applyPreset(lkr)}
                    aria-pressed={active}
                    className={cn(
                      "flex h-8 items-center rounded-md px-2.5 text-sm font-medium tabular-nums transition-colors",
                      active ? "bg-bitcoin text-black" : "bg-zinc-800 text-zinc-300 hover:text-white",
                    )}
                  >
                    {LKR_SYMBOL} {lkr.toLocaleString("en-US")}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-24 md:mt-32">
          <InfoSection />
        </div>
      </div>
    </section>
  );
}

/** A rate in a chip: shimmering digits in its shape until it loads, then rolling digits, "—" if it can't */
function RateValue({ value, skeleton, failed }: { value: number | null; skeleton: string; failed: boolean }) {
  const shown = useRollUp(value ?? undefined);
  if (value !== null) return <NumberFlow value={shown ?? value} format={rateFormat(value)} locales="en-US" />;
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
