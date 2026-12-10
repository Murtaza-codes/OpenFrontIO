import { html, svg, TemplateResult } from "lit";

// A countdown drawn as a seven-segment display (like a digital clock), so the
// time to a lobby's start reads at a glance instead of as a wrapped sentence.

type Segment = "a" | "b" | "c" | "d" | "e" | "f" | "g";

// Which segments light up for each digit:
//    aaa
//   f   b
//    ggg
//   e   c
//    ddd
const DIGIT_SEGMENTS: Record<string, readonly Segment[]> = {
  "0": ["a", "b", "c", "d", "e", "f"],
  "1": ["b", "c"],
  "2": ["a", "b", "g", "e", "d"],
  "3": ["a", "b", "g", "c", "d"],
  "4": ["f", "g", "b", "c"],
  "5": ["a", "f", "g", "c", "d"],
  "6": ["a", "f", "g", "e", "d", "c"],
  "7": ["a", "b", "c"],
  "8": ["a", "b", "c", "d", "e", "f", "g"],
  "9": ["a", "b", "c", "d", "f", "g"],
};

// One digit is 12x20 units. Segments are 1.6 thick with bevelled ends and a
// 0.5 gap between neighbours.
const HALF = 0.8;
const GAP = 0.5;
const DIGIT_ADVANCE = 15;
const COLON_ADVANCE = 6;

function horizontal(x1: number, x2: number, y: number): string {
  return [
    [x1, y],
    [x1 + HALF, y - HALF],
    [x2 - HALF, y - HALF],
    [x2, y],
    [x2 - HALF, y + HALF],
    [x1 + HALF, y + HALF],
  ]
    .map(([x, py]) => `${x},${py}`)
    .join(" ");
}

function vertical(x: number, y1: number, y2: number): string {
  return [
    [x, y1],
    [x + HALF, y1 + HALF],
    [x + HALF, y2 - HALF],
    [x, y2],
    [x - HALF, y2 - HALF],
    [x - HALF, y1 + HALF],
  ]
    .map(([px, y]) => `${px},${y}`)
    .join(" ");
}

const SEGMENT_POINTS: Record<Segment, string> = {
  a: horizontal(1 + GAP, 11 - GAP, 1),
  g: horizontal(1 + GAP, 11 - GAP, 10),
  d: horizontal(1 + GAP, 11 - GAP, 19),
  f: vertical(1, 1 + GAP, 10 - GAP),
  b: vertical(11, 1 + GAP, 10 - GAP),
  e: vertical(1, 10 + GAP, 19 - GAP),
  c: vertical(11, 10 + GAP, 19 - GAP),
};

const ALL_SEGMENTS = Object.keys(SEGMENT_POINTS) as Segment[];

/** "MM:SS", or "H:MM:SS" from an hour up. */
export function countdownDigits(totalSeconds: number): string {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const seconds = whole % 60;
  const mmss = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return hours > 0 ? `${hours}:${mmss}` : mmss;
}

/** Green with time to spare, amber in the last 30 seconds, red in the last 10. */
export function countdownColorClass(totalSeconds: number): string {
  if (totalSeconds <= 10) return "text-red-500";
  if (totalSeconds <= 30) return "text-amber-300";
  return "text-emerald-400";
}

function digitGroup(digit: string, x: number) {
  const lit = new Set(DIGIT_SEGMENTS[digit] ?? []);
  return svg`<g transform="translate(${x} 0)">
    ${ALL_SEGMENTS.map(
      (segment) =>
        svg`<polygon
          data-segment=${segment}
          data-lit=${lit.has(segment) ? "true" : "false"}
          points=${SEGMENT_POINTS[segment]}
          fill="currentColor"
          fill-opacity=${lit.has(segment) ? 1 : 0.1}
        ></polygon>`,
    )}
  </g>`;
}

function colonGroup(x: number) {
  return svg`<g transform="translate(${x} 0)" fill="currentColor">
    <rect x="1.2" y="5.4" width="1.6" height="1.6"></rect>
    <rect x="1.2" y="13" width="1.6" height="1.6"></rect>
  </g>`;
}

/**
 * The countdown as a seven-segment timer. `label` is the same time in words
 * for screen readers (the digits themselves are hidden from them).
 */
export function segmentCountdown(
  totalSeconds: number,
  label: string,
): TemplateResult {
  const text = countdownDigits(totalSeconds);
  let x = 0;
  const groups = [...text].map((char) => {
    const group = char === ":" ? colonGroup(x) : digitGroup(char, x);
    x += char === ":" ? COLON_ADVANCE : DIGIT_ADVANCE;
    return group;
  });
  const width = x - (DIGIT_ADVANCE - 12);
  const urgent = totalSeconds <= 10;
  return html`<span
    role="timer"
    aria-label=${label}
    class="inline-flex items-center ${countdownColorClass(totalSeconds)} ${
      urgent ? "motion-safe:animate-pulse" : ""
    }"
  >
    <svg
      viewBox="-1 -1 ${width + 2} 22"
      class="h-7 w-auto -skew-x-6 drop-shadow-[0_0_6px_currentColor]"
      aria-hidden="true"
    >
      ${groups}
    </svg>
  </span>`;
}
