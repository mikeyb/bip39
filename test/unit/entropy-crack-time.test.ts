import { describe, expect, it } from "vitest";
import {
  estimateEntropyCrackTime,
  effectiveEntropyBits,
  isFullySequentialDigits,
} from "../../src/mnemonic/entropy-crack-time.mjs";

const PATTERN16 = "fedcba9876543210";

describe("entropy-crack-time", () => {
  it("1024-bit non-pattern entropy is not instant", () => {
    const join = Array.from({ length: 256 }, (_, i) => ((i * 17 + 3) % 16).toString(16)).join(
      "",
    );
    const result = estimateEntropyCrackTime(1024, join);
    expect(result.display).not.toBe("instant");
    expect(result.warning).not.toContain("sequential digits");
  });

  it("1024-bit repeating hex pattern is not instant", () => {
    const join = PATTERN16.repeat(16);
    expect(join.length).toBe(256);
    const result = estimateEntropyCrackTime(1024, join);
    expect(result.display).not.toBe("instant");
    expect(result.effectiveBits).toBeLessThan(1024);
  });

  it("32 hex zeros show instant, not centuries", () => {
    const join = "0".repeat(32);
    const result = estimateEntropyCrackTime(128, join);
    expect(result.display).toBe("instant");
    expect(result.warning).toContain("repeated characters");
    expect(result.display).not.toMatch(/centuries/);
  });

  it("repeated short pattern lowers strength versus raw bits", () => {
    const join = "ab".repeat(20);
    const raw = 320;
    const effective = effectiveEntropyBits(raw, join);
    expect(effective).toBeLessThan(raw);
    const result = estimateEntropyCrackTime(raw, join);
    expect(result.display).not.toMatch(/centuries/);
  });

  it("only a sequential prefix does not tag the whole string as sequential digits", () => {
    const join = `0123456789abcdef${"fedcba9876543210".repeat(6)}`;
    expect(isFullySequentialDigits(join)).toBe(false);
    const result = estimateEntropyCrackTime(256, join);
    expect(result.warning).not.toContain("sequential digits");
  });

  it("fully sequential digit strings are flagged and weakened", () => {
    const join = "012012012012";
    expect(isFullySequentialDigits(join)).toBe(true);
    const result = estimateEntropyCrackTime(200, join);
    expect(result.warning).toContain("sequential digits");
    expect(result.effectiveBits).toBeLessThan(200);
  });

  it("low bit entropy warning applies between 1 and 127 bits, not at 0 or 128", () => {
    expect(estimateEntropyCrackTime(0, "").warning).toBe("");
    expect(estimateEntropyCrackTime(64, "a1b2c3d4").warning).toContain("low bit entropy");
    expect(estimateEntropyCrackTime(128, PATTERN16.repeat(2)).warning).not.toContain(
      "low bit entropy",
    );
  });
});