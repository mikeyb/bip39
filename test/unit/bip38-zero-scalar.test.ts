import { describe, expect, it } from "vitest";
import { bip38 } from "../../src/mnemonic/bip38-app.mjs";

describe("BIP38 encrypt rejects all-zero private key", () => {
  it("throws before scrypt when input scalar is zero", () => {
    expect(() => bip38.encrypt(new Uint8Array(32), false, "pass", () => {})).toThrow(
      /all-zero private key/i,
    );
  });
});