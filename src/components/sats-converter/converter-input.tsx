"use client";

import { useState } from "react";
import type React from "react";
import Image from "next/image";
import { RollingNumber } from "@/src/components/ui/rolling-number";
import { Check, Copy } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { useRollUp } from "@/src/hooks/use-roll-up";

interface ConverterInputProps {
  id: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  unit: string;
  name: string;
  iconSrc: string;
  placeholder?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  /**
   * While set (the price is loading), shimmering digits in the value's shape
   * stand in for it, in the same tabular figures, so nothing moves when the
   * number arrives.
   */
  skeleton?: string;
  /**
   * The value as a number with its format. While the box isn't being typed
   * in, it is drawn as a RollingNumber, so its digits roll to each new value.
   */
  flow?: { value: number; format: Intl.NumberFormatOptions };
}

/** The amount's type: same size, weight, tracking and figures everywhere it is drawn */
const AMOUNT_TEXT = "font-sans text-3xl font-medium tracking-[-0.02em] tabular-nums md:text-4xl";

/** One currency row of the converter: label line on top, a large amount input below. */
export function ConverterInput({
  id,
  value,
  onChange,
  unit,
  name,
  iconSrc,
  placeholder = "0",
  inputMode,
  onFocus,
  onBlur,
  disabled = false,
  skeleton,
  flow,
}: ConverterInputProps) {
  const loading = skeleton !== undefined;
  const [copied, setCopied] = useState(false);
  const [focused, setFocused] = useState(false);
  // Fields that opened on the skeleton roll up from 0 when the price lands;
  // the rupee field already shows its amount, so it doesn't
  const [startedLoading] = useState(loading);
  // The rolling number draws the value unless it is loading, empty or being typed in
  const showFlow = !loading && !focused && flow !== undefined && value !== "";
  const zeroed = useRollUp(showFlow, startedLoading);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value.replace(/,/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be unavailable (permissions, insecure context).
    }
  };

  return (
    <div
      className={cn(
        "rounded-lg bg-black px-5 py-4 ring-1 ring-zinc-800 transition-shadow focus-within:ring-2 focus-within:ring-bitcoin",
        disabled && !loading && "opacity-60",
      )}
      aria-busy={loading || undefined}
    >
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="flex items-center gap-2.5 text-sm text-zinc-400">
          <Image src={iconSrc} alt="" width={20} height={20} className="size-5" />
          <span className="font-semibold text-white">{unit}</span>
          <span>{name}</span>
        </label>
        <button
          type="button"
          onClick={copy}
          disabled={disabled || !value}
          aria-label={copied ? `${unit} amount copied` : `Copy ${unit} amount`}
          title={copied ? "Copied" : "Copy"}
          className="flex size-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-bitcoin disabled:pointer-events-none"
        >
          {copied ? <Check className="size-4 text-bitcoin" /> : <Copy className="size-4" />}
        </button>
      </div>
      {/* A long amount stays inside the box, as in the app: the input scrolls and the
          drawn number is clipped at the sides (not top and bottom, where digits roll) */}
      <div className="relative mt-2 overflow-x-clip">
        <input
          id={id}
          type="text"
          value={loading ? "" : value}
          onChange={onChange}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          placeholder={loading ? undefined : placeholder}
          inputMode={inputMode}
          disabled={disabled}
          autoComplete="off"
          spellCheck={false}
          className={cn(
            "w-full bg-transparent outline-none placeholder:text-zinc-600 disabled:cursor-not-allowed",
            AMOUNT_TEXT,
            // The input keeps the value (for screen readers, selection, copy) but the rolling number draws it
            showFlow ? "text-transparent caret-white" : "text-white",
          )}
        />
        {showFlow && (
          <span aria-hidden className={cn("pointer-events-none absolute inset-0 flex items-center text-white", AMOUNT_TEXT)}>
            <RollingNumber value={flow.value} format={flow.format} zeroed={zeroed} />
          </span>
        )}
        {loading && (
          // Same font, size and figures as the input, so the real value lands in place
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0 flex items-center bg-linear-to-r from-zinc-700 via-zinc-400 to-zinc-700 bg-size-[200%_100%] bg-clip-text text-transparent animate-shimmer-text motion-reduce:animate-none",
              AMOUNT_TEXT,
            )}
          >
            {skeleton}
          </span>
        )}
      </div>
    </div>
  );
}
