"use client";

import type React from "react";
import Image from "next/image";
import * as Accordion from "@radix-ui/react-accordion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { IMG } from "@/src/app/brand/brand-data";
import { convert, SATS_PER_BTC, type CalcRates, type CalcUnit } from "@/src/lib/calculator";
import { fbEvent } from "@/src/lib/facebook-pixel";
import { APP_URL } from "@/src/lib/site";
import { cn } from "@/src/lib/utils";
import { buttonVariants } from "../ui/button";
import { SATS_FAQ } from "./faq-data";

const LKR_SYMBOL = "රු.";

/** Common amounts, converted at the live price */
const LKR_AMOUNTS = [100, 500, 1_000, 5_000, 10_000];
const USD_AMOUNTS = [1, 10, 20, 50, 100];

/** Fixed: 1 BTC is always 100,000,000 sats */
const QUICK_REFERENCE = [1, 1_000, 100_000, 1_000_000];

/** The everyday example: a cup of tea */
const TEA_LKR = 100;

const group = (n: number) => n.toLocaleString("en-US");
const btcText = (sats: number) =>
  (sats / SATS_PER_BTC).toLocaleString("en-US", { maximumFractionDigits: 8 });

/** Whole sats for an amount, or null until the price loads */
const satsFor = (amount: number, unit: CalcUnit, rates: CalcRates | null) =>
  rates ? (convert(amount, unit, rates)?.sats ?? null) : null;

const SECTION_TITLE = "type-h3 text-white";
const BODY = "type-lede text-zinc-400";

/** Everything below the converter: tables, explainers, the app, and questions. */
export function InfoSection({ rates }: { rates: CalcRates | null }) {
  return (
    <div className="flex flex-col gap-24 md:gap-32">
      {/* The quick reference, then common amounts */}
      <section aria-labelledby="amounts-title">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="amounts-title" className={SECTION_TITLE}>
            Rupees and dollars in sats
          </h2>
          <p className={cn(BODY, "mt-3")}>Common amounts at today&apos;s price.</p>
        </div>
        <div className="mt-10 grid gap-2 md:mt-12 md:grid-cols-3">
          <div className="rounded-xl bg-zinc-900 p-6 md:p-7">
            <h3 className="text-xl font-medium tracking-[-0.01em] text-white">Quick reference</h3>
            <p className="mt-1 text-sm text-zinc-400">1 BTC = 100,000,000 sats</p>
            <Table
              head={["Sats", "Bitcoin"]}
              rows={QUICK_REFERENCE.map((sats) => [
                `${group(sats)} ${sats === 1 ? "sat" : "sats"}`,
                `${btcText(sats)} BTC`,
              ])}
            />
          </div>
          <AmountTable
            title="Rupees to sats"
            head="Rupees"
            rows={LKR_AMOUNTS.map((lkr) => ({
              label: `${LKR_SYMBOL} ${group(lkr)}`,
              sats: satsFor(lkr, "lkr", rates),
            }))}
          />
          <AmountTable
            title="Dollars to sats"
            head="Dollars"
            rows={USD_AMOUNTS.map((usd) => ({
              label: `$${group(usd)}`,
              sats: satsFor(usd, "usd", rates),
            }))}
          />
        </div>
      </section>

      {/* What are sats? */}
      <Explainer id="what-are-sats" title="What are sats?" icon="/images/icons-3d/app-calculator.webp">
        <p>
          Sats, short for satoshis, are the smallest unit of bitcoin, named after its creator Satoshi
          Nakamoto.
        </p>
        <p>
          One rupee has 100 cents.
          <br />
          One bitcoin has 100,000,000 sats.
        </p>
        <p>Sats make small amounts of bitcoin easier to work with.</p>
        <p>
          <strong className="font-medium text-white">Example:</strong> 0.000005 BTC = 500 sats
        </p>
      </Explainer>

      {/* Sats in everyday amounts */}
      <Explainer
        id="sats-everyday"
        title="Sats make bitcoin easier to use"
        icon="/images/icons-3d/app-coins.webp"
        flip
      >
        <p>Instead of long decimals, you work with whole numbers.</p>
        <TeaExample rates={rates} />
        <p>Sats are easier to read, compare and use every day.</p>
      </Explainer>

      {/* The app */}
      <a
        href={APP_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => fbEvent("Lead", { content_name: "app" })}
        className="group relative block overflow-hidden rounded-xl bg-bitcoin p-7 outline-none focus-visible:ring-2 focus-visible:ring-white md:p-10"
      >
        {/* Brand rule: on Satoshi Orange, marks are used in black. The Yaka
            sits large on the right and is cropped by the panel edge. */}
        <Image
          src={IMG.yakaSvg}
          alt=""
          width={IMG.yaka.w}
          height={IMG.yaka.h}
          unoptimized
          className="pointer-events-none absolute top-1/2 -right-10 hidden h-[135%] w-auto -translate-y-1/2 brightness-0 md:block lg:right-6"
        />
        <div className="relative max-w-2xl md:pr-56">
          <p className="type-eyebrow text-black/70">Bitcoin Deepa app</p>
          <h2 className="mt-3 type-h3 text-black">Stack more sats, paid in rupees.</h2>
          <p className="mt-4 type-lede text-black/75">
            Buy, send and save sats on a weekly or monthly plan. Open it in your browser or right
            inside Telegram.
          </p>
          {/* The whole panel is the link; this is its button-shaped label. */}
          <span className={cn(buttonVariants({ variant: "dark" }), "mt-8 w-fit group-hover:bg-zinc-900")}>
            Open the app <ArrowUpRight />
          </span>
        </div>
      </a>

      {/* Questions */}
      <section aria-labelledby="sats-faq-title" className="mx-auto w-full max-w-3xl">
        <h2 id="sats-faq-title" className={cn(SECTION_TITLE, "text-center")}>
          Questions about sats
        </h2>
        <Accordion.Root
          type="single"
          collapsible
          defaultValue="item-0"
          className="mt-10 flex flex-col gap-1 md:mt-12"
        >
          {SATS_FAQ.map((f, i) => (
            <Accordion.Item key={f.question} value={`item-${i}`} className="overflow-hidden rounded-lg bg-zinc-900">
              <Accordion.Header className="flex">
                <Accordion.Trigger className="group flex flex-1 cursor-pointer items-start justify-between gap-6 px-5 py-4 text-left text-base font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-bitcoin focus-visible:ring-inset md:px-6 md:py-5 md:text-lg">
                  {f.question}
                  <ChevronDown
                    aria-hidden
                    className="pointer-events-none size-5 shrink-0 translate-y-0.5 text-zinc-500 transition-transform duration-200 group-data-[state=open]:rotate-180 md:translate-y-1"
                  />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                <div className="px-5 pb-5 md:px-6 md:pb-6">
                  <p className="text-base leading-relaxed text-pretty text-zinc-400 md:text-[17px]">{f.answer}</p>
                  {f.links && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {f.links.map((l) => (
                        <a
                          key={l.label}
                          href={l.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-8 items-center gap-1 rounded-md bg-zinc-800 px-2.5 text-sm text-zinc-300 transition-colors hover:text-bitcoin"
                        >
                          {l.label} <ArrowUpRight className="size-3.5" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </section>
    </div>
  );
}

/** A card with an amount → sats table */
function AmountTable({
  title,
  head,
  rows,
}: {
  title: string;
  head: string;
  rows: { label: string; sats: number | null }[];
}) {
  return (
    <div className="rounded-xl bg-zinc-900 p-6 md:p-7">
      <h3 className="text-xl font-medium tracking-[-0.01em] text-white">{title}</h3>
      <p className="mt-1 text-sm text-zinc-400">At the live price</p>
      <Table
        head={[head, "Sats"]}
        rows={rows.map((r) => [
          r.label,
          r.sats === null ? <Shimmer key="s">00,000 sats</Shimmer> : `${group(r.sats)} sats`,
        ])}
      />
    </div>
  );
}

function Table({ head, rows }: { head: [string, string]; rows: React.ReactNode[][] }) {
  return (
    <table className="mt-5 w-full text-left tabular-nums">
      <thead>
        <tr className="border-b border-zinc-800 text-sm text-zinc-500">
          <th scope="col" className="pb-2 font-medium">
            {head[0]}
          </th>
          <th scope="col" className="pb-2 text-right font-medium">
            {head[1]}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([a, b], i) => (
          <tr key={i} className="border-b border-zinc-800 last:border-b-0">
            <td className="py-3 text-zinc-300">{a}</td>
            <td className="py-3 text-right font-medium text-white">{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Text with an icon beside it; `flip` puts the icon on the left */
function Explainer({
  id,
  title,
  icon,
  flip = false,
  children,
}: {
  id: string;
  title: string;
  icon: string;
  flip?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="mx-auto grid w-full max-w-5xl items-center gap-10 md:grid-cols-2 md:gap-16"
    >
      <div className={cn(flip && "md:order-2")}>
        {/* Phones: a small icon over the heading instead of the big panel */}
        <Image src={icon} alt="" width={128} height={128} className="mb-5 size-16 md:hidden" />
        <h2 id={`${id}-title`} className={SECTION_TITLE}>
          {title}
        </h2>
        <div className={cn(BODY, "mt-5 space-y-4")}>{children}</div>
      </div>
      <div
        className={cn(
          "relative mx-auto hidden aspect-square w-full max-w-80 items-center justify-center md:flex",
          flip && "md:order-1",
        )}
      >
        {/* No card: just a soft glow behind the icon that fades out before any edge */}
        <div aria-hidden className="absolute inset-0 bg-radial-[circle_closest-side] from-bitcoin/15 to-transparent" />
        <Image src={icon} alt="" width={128} height={128} className="relative size-28 md:size-32" />
      </div>
    </section>
  );
}

/** "A රු. 100 cup of tea is 635 sats", at the live price */
function TeaExample({ rates }: { rates: CalcRates | null }) {
  const sats = satsFor(TEA_LKR, "lkr", rates);
  return (
    <p className="tabular-nums">
      A <strong className="font-medium text-white">{LKR_SYMBOL} {TEA_LKR}</strong> cup of tea is{" "}
      {sats === null ? <Shimmer>000 sats</Shimmer> : `${group(sats)} sats`}
      <br />
      <em className="text-zinc-500">
        or {sats === null ? <Shimmer>0.00000000</Shimmer> : btcText(sats)} BTC
      </em>
    </p>
  );
}

/** Placeholder digits that shimmer while the price loads */
function Shimmer({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-label="Loading"
      className="bg-linear-to-r from-zinc-600 via-zinc-300 to-zinc-600 bg-size-[200%_100%] bg-clip-text text-transparent animate-shimmer-text motion-reduce:animate-none"
    >
      {children}
    </span>
  );
}
