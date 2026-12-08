import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

const srcJs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src/js");

function loadShuffleApi(): {
  splitPhraseCardGroups: (wordCount: number, hashFirstWord: number) => {
    group: number[][] | null;
    error: string | null;
  };
} {
  const window = new Window({ url: "http://localhost/" });
  window.eval(readFileSync(path.join(srcJs, "split-phrase-shuffle.js"), "utf8"));
  const g = window as unknown as {
    splitPhraseCardGroups: (wordCount: number, hashFirstWord: number) => {
      group: number[][] | null;
      error: string | null;
    };
  };
  return { splitPhraseCardGroups: g.splitPhraseCardGroups };
}

describe("splitPhraseCardGroups (#16)", () => {
  const { splitPhraseCardGroups } = loadShuffleApi();

  for (const hashFirstWord of [0, 2147483647, -2147483647]) {
    it(`hides four words on each card when SHA-256 word is ${hashFirstWord}`, () => {
      const result = splitPhraseCardGroups(12, hashFirstWord);
      expect(result.error).toBeNull();
      expect(result.group).not.toBeNull();
      const hiddenPerCard = result.group!.map((indexes) => indexes.length);
      expect(hiddenPerCard).toEqual([4, 4, 4]);
      const allHidden = result.group!.flat().sort((a, b) => a - b);
      expect(allHidden).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    });
  }
});