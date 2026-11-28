import { MASK_FILL, MASK_LINES, YAKA_VIEWBOX } from "./yaka-paths";

/** Yaka.svg's gradient stops (brand kit, 04-Yaka-Symbol). */
const STOPS: [offset: string, color: string][] = [
  ["0", "#f6921e"],
  [".21", "#f58d1e"],
  [".44", "#f2801f"],
  [".67", "#ee6b21"],
  [".91", "#e94d24"],
  ["1", "#e74126"],
];

/**
 * The hero Yaka, drawn by hand as in the Bitcoin Deepa app's landing: the
 * mask's lines grow out from the eyes, then the official mark fills in once
 * traced and floats gently. No glow or other effects on the mark (brand
 * guidelines, Misuse). Inline SVG animated with CSS (globals.css, "Hero
 * Yaka"), so it starts with the server-rendered HTML, before hydration. Only
 * one on the page (fixed gradient ids).
 */
export function DrawnYaka({ className }: { className?: string }) {
  return (
    <div className={`relative aspect-[543.84/668.88] ${className ?? ""}`}>
      <div className="yaka-float absolute inset-0">
        <svg viewBox={YAKA_VIEWBOX} role="img" aria-label="Bitcoin Deepa Yaka mark" className="absolute inset-0 size-full">
          <defs>
            {/* Same gradients as Yaka.svg: diagonal fill and stroke */}
            <linearGradient id="hero-yaka-f" x1="41.89" y1="608.26" x2="501.95" y2="148.2" gradientUnits="userSpaceOnUse">
              {STOPS.map(([offset, color]) => (
                <stop key={offset} offset={offset} stopColor={color} />
              ))}
            </linearGradient>
            <linearGradient id="hero-yaka-s" x1="41.01" y1="610.41" x2="502.82" y2="148.6" gradientUnits="userSpaceOnUse">
              {STOPS.map(([offset, color]) => (
                <stop key={offset} offset={offset} stopColor={color} />
              ))}
            </linearGradient>
          </defs>
          <path
            className="yaka-fill"
            d={MASK_FILL}
            fill="url(#hero-yaka-f)"
            stroke="url(#hero-yaka-s)"
            strokeMiterlimit={10}
          />
          <g className="yaka-lines" fill="none" stroke="url(#hero-yaka-s)" strokeLinecap="round">
            {MASK_LINES.map(([d, t], i) => (
              // Eyes first, the farthest flames last. Each stroke counts as
              // 100 long (pathLength); the gap and start offset run past it,
              // so no round cap shows as a dot at either end before it starts.
              <path
                key={i}
                d={d}
                pathLength={100}
                style={{ animationDelay: `${(0.3 + t * 1.3).toFixed(2)}s` }}
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}
