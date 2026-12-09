import { describe, expect, it } from "vitest";
import {
  estimateEntropyCrackTime,
  effectiveEntropyBits,
  formatCrackTimeFromBits,
  isFullySequentialDigits,
} from "../../src/mnemonic/entropy-crack-time.mjs";

const PATTERN16 = "fedcba9876543210";

/** 256 hex chars, period 256 (non-repeating). */
const NON_REPEATING_256_HEX =
  "4e36d194eb128fe8ffd09dbc45f5f14a8f16864414035906bbf3aa5e912faccff0730537a3bd837c6b1b0d9e2e10bc349713b94a59851d1651e00eda3b254300770931a8af95c388ed152ac2d3aa6fabe76fa1489997619d80d672b19871eea70a9c4f54bf2a5af2dd493c52842b765b473fc77f366cf12f73d1e2ed5b0d8a04";

/** 512 hex chars, period 512 (non-repeating). */
const NON_REPEATING_512_HEX =
  "4e36d194eb128fe8ffd09dbc45f5f14a8f16864414035906bbf3aa5e912faccff0730537a3bd837c6b1b0d9e2e10bc349713b94a59851d1651e00eda3b254300770931a8af95c388ed152ac2d3aa6fabe76fa1489997619d80d672b19871eea70a9c4f54bf2a5af2dd493c52842b765b473fc77f366cf12f73d1e2ed5b0d8a04f3023aefd63063c0f52982e9750f6d05a4fbfb24f4399c5856254e7b98f948a8e05783306abe705e47c7dd174e2616fe6e6f0eb1acc78423ca57f9cf8bc5ac3bc4e8be93d6f0463ce44bf2f2ea96898ef88e48119bd402c4b5316a7ea01a4cd8c45aa5461874ee3d53022aa079961e422d7c23582291d0b011b06e53aae026bc";

describe("entropy-crack-time", () => {
  it("2048-bit non-repeating hex stays finite at huge scale", () => {
    expect(NON_REPEATING_512_HEX.length).toBe(512);
    const result = estimateEntropyCrackTime(2048, NON_REPEATING_512_HEX);
    expect(result.display).not.toBe("instant");
    expect(result.display).not.toContain("Infinity");
    expect(result.display).not.toContain("NaN");
    expect(result.display).toMatch(/centuries/);
  });

  it("1024-bit non-repeating hex is finite and strong", () => {
    expect(NON_REPEATING_256_HEX.length).toBe(256);
    const result = estimateEntropyCrackTime(1024, NON_REPEATING_256_HEX);
    expect(result.display).not.toBe("instant");
    expect(result.display).not.toContain("Infinity");
    expect(result.display).not.toContain("NaN");
    expect(result.warning).not.toContain("no usable entropy");
  });

  it("formatCrackTimeFromBits never emits Infinity for very large bit counts", () => {
    const display = formatCrackTimeFromBits(2000);
    expect(display).not.toContain("Infinity");
    expect(display).toMatch(/10\^\d+ centuries|more than 10\^100 centuries/);
  });

  it("1024-bit all-zero input is instant with a weak-entropy warning", () => {
    const join = "0".repeat(256);
    const result = estimateEntropyCrackTime(1024, join);
    expect(result.display).toBe("instant");
    expect(result.warning).toContain("no usable entropy");
    expect(result.effectiveBits).toBe(0);
  });

  it("1024-bit repeating hex pattern is not instant", () => {
    const join = PATTERN16.repeat(16);
    expect(join.length).toBe(256);
    const result = estimateEntropyCrackTime(1024, join);
    expect(result.display).not.toBe("instant");
    expect(result.effectiveBits).toBeLessThan(1024);
  });

  it("32 hex zeros show instant with weak warning, not centuries", () => {
    const join = "0".repeat(32);
    const result = estimateEntropyCrackTime(128, join);
    expect(result.display).toBe("instant");
    expect(result.warning).toContain("no usable entropy");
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