"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { cn } from "@/src/lib/utils";

/**
 * A number whose digits roll to each new value, like an odometer.
 *
 * - Digits roll with the trend: when the number goes up every changed digit
 *   rolls up (wrapping 9 → 0), when it goes down they roll down.
 * - Digits fade out at the top and bottom edges while they roll.
 * - Added digits and separators grow in from zero width and roll up from 0;
 *   removed ones roll to 0 and shrink away, so the rest of the number slides.
 *
 * Each digit is a column of digits moved with a CSS transform, so the roll runs
 * on the compositor: nothing is measured, and many numbers can roll at once.
 * Only digits that are being added or removed animate their width. Digits are
 * matched by place value (units with units, first decimal with first decimal).
 *
 * With `zeroed`, the value's digits are drawn as zeros in the same shape
 * ("15,640,660" as "00,000,000"); turning it off rolls them up to the value
 * without the number changing width (see useRollUp).
 *
 * Use tabular figures on the text around it so every digit is the same width.
 */
export function RollingNumber({
  value: realValue,
  format,
  locales = "en-US",
  zeroed = false,
  className,
}: {
  value: number;
  format?: Intl.NumberFormatOptions;
  locales?: string;
  zeroed?: boolean;
  className?: string;
}) {
  const formatter = useMemo(
    () => new Intl.NumberFormat(locales, format),
    // The options object is usually written inline; compare it by content
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locales, JSON.stringify(format)],
  );
  const realText = formatter.format(realValue);
  const text = zeroed ? realText.replace(/[0-9]/g, "0") : realText;
  const value = zeroed ? 0 : realValue;

  // What is on screen: the current characters, the ones on their way out, and
  // which way the last change went
  const [state, setState] = useState(() => ({
    value,
    text,
    tokens: tokenize(text),
    exiting: [] as Token[],
    trend: 0,
  }));
  if (text !== state.text || value !== state.value) {
    const tokens = text === state.text ? state.tokens : tokenize(text);
    const keys = new Set(tokens.map((t) => t.key));
    const removed = state.tokens.filter((t) => !keys.has(t.key));
    const removedKeys = new Set(removed.map((t) => t.key));
    setState({
      value,
      text,
      tokens,
      exiting: [...state.exiting.filter((t) => !keys.has(t.key) && !removedKeys.has(t.key)), ...removed],
      trend: Math.sign(value - state.value),
    });
  }

  // Drop the removed characters once they have shrunk away
  useEffect(() => {
    if (state.exiting.length === 0) return;
    const id = setTimeout(() => setState((s) => ({ ...s, exiting: [] })), DURATION);
    return () => clearTimeout(id);
  }, [state.exiting]);

  // Characters on screen in the first paint show as they are; any added after
  // that (the number grew) animate in
  const [painted, setPainted] = useState(false);
  useEffect(() => setPainted(true), []);

  const cells = [
    ...state.tokens.map((t) => ({ ...t, exiting: false })),
    ...state.exiting.map((t) => ({ ...t, exiting: true })),
  ].sort((a, b) => a.rank - b.rank);

  return (
    <span
      className={cn("inline-flex whitespace-pre", className)}
      style={ROOT_STYLE}
      role="img"
      aria-label={realText}
    >
      {cells.map((t) => (
        <Cell key={t.key} token={t} exiting={t.exiting} enter={painted} trend={state.trend} />
      ))}
    </span>
  );
}

/** How long a roll, and a character growing in or shrinking away, takes */
const DURATION = 900;
/** NumberFlow's spring-shaped roll curve */
const SPRING =
  "linear(0,.005,.019,.039,.066,.096,.129,.165,.202,.24,.278,.316,.354,.39,.426,.461,.494,.526,.557,.586,.614,.64,.665,.689,.711,.731,.751,.769,.786,.802,.817,.831,.844,.856,.867,.877,.887,.896,.904,.912,.919,.925,.931,.937,.942,.947,.951,.955,.959,.962,.965,.968,.971,.973,.976,.978,.98,.981,.983,.984,.986,.987,.988,.989,.99,.991,.992,.992,.993,.994,.994,.995,.995,.996,.996,.9963,.9967,.9969,.9972,.9975,.9977,.9979,.9981,.9982,.9984,.9985,.9987,.9988,.9989,1)";
/** Height of the faded band above and below the number */
const FADE = "0.25em";
/** Distance between two digits in a column: a line, plus the fade, so the
 * digits above and below stay out of sight while at rest */
const STEP = `(1lh + ${FADE})`;

// The number gets a faded band above and below it (padding that the negative
// margin takes back out of the layout), which digits roll through
const ROOT_STYLE: CSSProperties = {
  paddingBlock: FADE,
  marginBlock: `-${FADE}`,
  // The digit columns reach far above and below; keep them out of the page's
  // scrollable area as well as out of sight
  overflowY: "clip",
  maskImage: `linear-gradient(to bottom, transparent, #000 ${FADE}, #000 calc(100% - ${FADE}), transparent)`,
  WebkitMaskImage: `linear-gradient(to bottom, transparent, #000 ${FADE}, #000 calc(100% - ${FADE}), transparent)`,
};

const CELL_TRANSITION = `grid-template-columns ${DURATION}ms ${SPRING}, opacity 450ms ease-out`;

/**
 * One character. Grows from zero width when added after the first paint and
 * shrinks back when removed; the width is a 0fr → 1fr grid track, so the
 * characters around it slide over without anything being measured. The
 * character itself stays whole, centred on its shrinking slot, and fades.
 */
function Cell({
  token,
  exiting,
  enter,
  trend,
}: {
  token: Token;
  exiting: boolean;
  enter: boolean;
  trend: number;
}) {
  const [entered, setEntered] = useState(!enter);
  useEffect(() => {
    if (entered) return;
    // Paint it closed once, then open it so the width and roll transition
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)));
    return () => cancelAnimationFrame(id);
  }, [entered]);
  const open = entered && !exiting;

  return (
    <span
      aria-hidden
      className="inline-grid motion-reduce:transition-none!"
      style={{
        gridTemplateColumns: open ? "1fr" : "0fr",
        opacity: open ? 1 : 0,
        transition: CELL_TRANSITION,
      }}
    >
      <span className="flex min-w-0 justify-center">
        {token.digit === null ? (
          // Drawn by CSS, like the digits, so the page's text (copy, find) isn't cluttered
          <span data-char={token.char} className="before:content-[attr(data-char)]" />
        ) : (
          <Digit digit={open ? token.digit : 0} trend={trend} />
        )}
      </span>
    </span>
  );
}

// The column holds the digits for positions LOW…HIGH (each position shows
// its value mod 10), so a roll can go up to 9 steps either way and two rolls
// can stack before the column has to jump
const LOW = -20;
const HIGH = 29;
const COLUMN = Array.from({ length: HIGH - LOW + 1 }, (_, i) => mod10(i + LOW)).join("\n");

/**
 * A digit in a one-line window. Rolling moves its column by whole positions:
 * forward (up) when the number grew, back (down) when it shrank, wrapping
 * past 9 and 0. At rest the position is brought back to 0…9 without a
 * transition, which shows the same digit.
 */
function Digit({ digit, trend }: { digit: number; trend: number }) {
  const [s, setS] = useState({ digit, pos: digit, snap: false });
  if (digit !== s.digit) {
    const up = mod10(digit - s.digit);
    const delta = trend > 0 ? up : trend < 0 ? up - 10 : digit - s.digit;
    const pos = s.pos + delta;
    // Out of the column: jump to the digit instead of rolling
    if (pos < LOW || pos > HIGH) setS({ digit, pos: digit, snap: true });
    else setS({ digit, pos, snap: false });
  }

  // After a jump, turn the transition back on once it has been painted
  useEffect(() => {
    if (!s.snap) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setS((p) => ({ ...p, snap: false })));
    });
    return () => cancelAnimationFrame(id);
  }, [s.snap]);

  return (
    <span className="relative inline-block">
      {/* Gives the window the width and height of one digit */}
      <span className="invisible before:content-['0']" />
      {/* The digits are drawn by CSS from data-column: kept out of the page's
          text, so copying or searching the page doesn't pick up 0–9 columns */}
      <span
        data-column={COLUMN}
        className="absolute inset-x-0 text-center before:content-[attr(data-column)] motion-reduce:transition-none!"
        style={{
          // A digit per line; the taller lines keep the glyphs
          // where the surrounding text has them (top pulls up the extra half).
          // In line-height, lh is the parent's line; below, it is this one's.
          lineHeight: `calc${STEP}`,
          top: `calc(${FADE} / -2)`,
          transform: `translateY(calc(${LOW - s.pos} * 1lh))`,
          transition: s.snap ? "none" : `transform ${DURATION}ms ${SPRING}`,
        }}
        onTransitionEnd={(e) => {
          if (e.target !== e.currentTarget) return;
          // Settle back into 0…9 so the next roll has room either way
          setS((p) => (p.pos >= 0 && p.pos <= 9 ? p : { ...p, pos: mod10(p.pos), snap: true }));
        }}
      />
    </span>
  );
}

function mod10(n: number) {
  return ((n % 10) + 10) % 10;
}

/** A character of the formatted number; `rank` orders it left to right */
type Token = { key: string; char: string; digit: number | null; rank: number };

/**
 * Splits "12,345.67" into characters keyed by place value: integer digits by
 * their place from the decimal point (units = i0), separators and signs by the
 * place they sit before, fraction digits by position. Same place, same key, so
 * a digit keeps its column from one value to the next.
 */
function tokenize(text: string): Token[] {
  const dot = text.indexOf(".");
  const int = dot === -1 ? text : text.slice(0, dot);
  const frac = dot === -1 ? "" : text.slice(dot + 1);

  const tokens: Token[] = [];
  let place = 0;
  for (let i = int.length - 1; i >= 0; i--) {
    const char = int[i];
    if (char >= "0" && char <= "9") {
      tokens.push({ key: `i${place}`, char, digit: Number(char), rank: -2 * place });
      place++;
    } else {
      // Between the digit at `place` (left of it) and the one at place - 1
      tokens.push({ key: `s${place}-${char}`, char, digit: null, rank: -2 * place + 1 });
    }
  }

  if (dot !== -1) {
    tokens.push({ key: "dot", char: ".", digit: null, rank: 1 });
    [...frac].forEach((char, i) =>
      tokens.push({
        key: `f${i}`,
        char,
        digit: char >= "0" && char <= "9" ? Number(char) : null,
        rank: 2 + i,
      }),
    );
  }
  return tokens.sort((a, b) => a.rank - b.rank);
}
