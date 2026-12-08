"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { fetchBtcPrice, type BtcPrice } from "@/src/lib/btc-price"
import { convert, SATS_PER_BTC, type CalcUnit } from "@/src/lib/calculator"

export interface ConversionResult {
  sats: number
  usd: number
  btc: number
  lkr: number
}

/** Refetch the price this often, like the app (the proxy caches it 30s too) */
const REFRESH_MS = 30_000

// One price for every converter on the page, fetched once and refreshed.
let cachedPrice: BtcPrice | null = null
let pricePromise: Promise<BtcPrice> | null = null

function loadPrice(): Promise<BtcPrice> {
  if (!pricePromise) {
    pricePromise = fetchBtcPrice()
      .then((price) => {
        cachedPrice = price
        return price
      })
      .finally(() => {
        pricePromise = null
      })
  }
  return pricePromise
}

/** A typed amount that can't be converted (negative, NaN) counts as 0 */
const cleanAmount = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0)

/**
 * Sats ⇄ BTC ⇄ USD ⇄ LKR at the BitcoinDeepa price, with the app's math
 * (lib/calculator): the typed unit keeps its exact value, BTC and sats round
 * down to whole sats, LKR and USD to cents.
 */
export function useSatsConverterSync(
  initial: { amount: number; unit: CalcUnit } = { amount: 10_000, unit: "lkr" },
) {
  const [rates, setRates] = useState<BtcPrice | null>(cachedPrice)
  const [hasError, setHasError] = useState(false)
  /** When the price was last loaded, for the "updated 14:05" note */
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const [input, setInput] = useState<{ amount: number; unit: CalcUnit }>(() => ({
    amount: initial.unit === "sats" ? Math.round(cleanAmount(initial.amount)) : cleanAmount(initial.amount),
    unit: initial.unit,
  }))

  const [isRetrying, setIsRetrying] = useState(false)
  const activeRef = useRef(true)
  const loadedAtRef = useRef(0)

  const refresh = useCallback(
    () =>
      loadPrice()
        .then((price) => {
          if (!activeRef.current) return
          loadedAtRef.current = Date.now()
          setRates(price)
          setUpdatedAt(loadedAtRef.current)
          setHasError(false)
        })
        .catch((error) => {
          console.error("Failed to load the bitcoin price:", error)
          // Keep showing the last good price; only flag an error without one
          if (activeRef.current && !cachedPrice) setHasError(true)
        }),
    [],
  )

  useEffect(() => {
    activeRef.current = true
    refresh()
    const interval = setInterval(refresh, REFRESH_MS)
    // Background tabs slow timers down: when the tab is back, catch up if the price is stale
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - loadedAtRef.current >= REFRESH_MS) {
        refresh()
      }
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      activeRef.current = false
      clearInterval(interval)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [refresh])

  /** Try loading the price again now (the "Try again" button when it failed) */
  const retry = useCallback(() => {
    setIsRetrying(true)
    refresh().finally(() => {
      if (activeRef.current) setIsRetrying(false)
    })
  }, [refresh])

  const result = useMemo<ConversionResult & { isLoading: boolean; hasError: boolean }>(() => {
    const converted = rates ? convert(input.amount, input.unit, rates) : null
    if (converted) {
      return {
        sats: converted.sats ?? 0,
        btc: converted.btc ?? 0,
        usd: converted.usd ?? 0,
        lkr: converted.lkr ?? 0,
        isLoading: false,
        hasError: false,
      }
    }
    // No price yet: sats and BTC are a fixed ratio, the rest waits
    const sats = input.unit === "btc" ? Math.floor(input.amount * SATS_PER_BTC) : input.unit === "sats" ? input.amount : 0
    return {
      sats,
      btc: sats / SATS_PER_BTC,
      usd: 0,
      lkr: 0,
      isLoading: !hasError,
      hasError,
    }
  }, [rates, input, hasError])

  const setSats = useCallback((value: number) => {
    setInput({ amount: Math.round(cleanAmount(value)), unit: "sats" })
  }, [])
  const setFromBtc = useCallback((value: number) => {
    setInput({ amount: cleanAmount(value), unit: "btc" })
  }, [])
  const setFromUsd = useCallback((value: number) => {
    setInput({ amount: cleanAmount(value), unit: "usd" })
  }, [])
  const setFromLkr = useCallback((value: number) => {
    setInput({ amount: cleanAmount(value), unit: "lkr" })
  }, [])

  return {
    sats: result.sats,
    setSats,
    setFromUsd,
    setFromLkr,
    setFromBtc,
    result,
    /** The amount and unit last typed (or picked from a preset) */
    input,
    /** The live price, or null until it has loaded */
    rates,
    /** When the price was last loaded (ms), or null before the first load */
    updatedAt,
    retry,
    isRetrying,
    isReady: rates !== null,
  }
}
