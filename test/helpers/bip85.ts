import { BIP85 } from "../../src/mnemonic/bip85-app.mjs";

export function deriveBip85MnemonicFromXprv(
  rootXprv: string,
  language: number,
  words: 12 | 18 | 24,
  index: number,
): string {
  return BIP85.fromBase58(rootXprv).deriveBIP39(language, words, index).toMnemonic();
}

export function deriveBip85EntropyHexFromMnemonic(rootMnemonic: string, index: number): string {
  return BIP85.fromMnemonic(rootMnemonic).deriveWIF(index).toEntropy();
}