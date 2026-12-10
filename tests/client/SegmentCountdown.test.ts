import { render } from "lit";
import { describe, expect, it } from "vitest";
import {
  countdownColorClass,
  countdownDigits,
  segmentCountdown,
} from "../../src/client/components/ui/SegmentCountdown";

function mount(seconds: number, label = "Starting in 1min 14s"): HTMLElement {
  const container = document.createElement("div");
  render(segmentCountdown(seconds, label), container);
  return container;
}

// The lit segments of each digit, in order, as one string per digit.
function litSegments(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll("svg > g"))
    .filter((g) => g.querySelector("polygon") !== null)
    .map((g) =>
      Array.from(g.querySelectorAll('polygon[data-lit="true"]'))
        .map((p) => p.getAttribute("data-segment"))
        .sort()
        .join(""),
    );
}

describe("countdownDigits", () => {
  it("reads as MM:SS under an hour", () => {
    expect(countdownDigits(74)).toBe("01:14");
    expect(countdownDigits(0)).toBe("00:00");
    expect(countdownDigits(3599)).toBe("59:59");
  });

  it("adds hours from an hour up", () => {
    expect(countdownDigits(3725)).toBe("1:02:05");
  });

  it("never shows a negative or fractional time", () => {
    expect(countdownDigits(-5)).toBe("00:00");
    expect(countdownDigits(59.9)).toBe("00:59");
  });
});

describe("countdownColorClass", () => {
  it("turns amber in the last 30 seconds and red in the last 10", () => {
    expect(countdownColorClass(31)).toBe("text-emerald-400");
    expect(countdownColorClass(30)).toBe("text-amber-300");
    expect(countdownColorClass(11)).toBe("text-amber-300");
    expect(countdownColorClass(10)).toBe("text-red-500");
  });
});

describe("segmentCountdown", () => {
  it("lights the right segments for every digit", () => {
    // 01:23, 45:56, 07:58 and 09:00 cover all ten digits between them.
    expect(litSegments(mount(83))).toEqual([
      "abcdef", // 0
      "bc", // 1
      "abdeg", // 2
      "abcdg", // 3
    ]);
    expect(litSegments(mount(45 * 60 + 56))).toEqual([
      "bcfg", // 4
      "acdfg", // 5
      "acdfg", // 5
      "acdefg", // 6
    ]);
    expect(litSegments(mount(7 * 60 + 58))).toEqual([
      "abcdef", // 0
      "abc", // 7
      "acdfg", // 5
      "abcdefg", // 8
    ]);
    expect(litSegments(mount(9 * 60))).toEqual([
      "abcdef", // 0
      "abcdfg", // 9
      "abcdef", // 0
      "abcdef", // 0
    ]);
  });

  it("is a timer named by the time in words, with the digits hidden from screen readers", () => {
    const container = mount(74, "Starting in 1min 14s");
    const timer = container.querySelector('[role="timer"]')!;
    expect(timer.getAttribute("aria-label")).toBe("Starting in 1min 14s");
    expect(timer.querySelector("svg")!.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("pulses only in the last 10 seconds, and only when motion is allowed", () => {
    const calm = mount(11).querySelector('[role="timer"]')!;
    expect(calm.className).not.toContain("animate-pulse");
    const urgent = mount(10).querySelector('[role="timer"]')!;
    expect(urgent.className).toContain("motion-safe:animate-pulse");
  });
});
