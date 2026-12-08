var SPLIT_PRNG_MODULUS = 2147483647;
var SPLIT_PRNG_MULTIPLIER = 16807;
var SPLIT_PRNG_MAX = 2147483646;

function clampSplitPrngSeed(hashFirstWord) {
    var seed = Math.abs(hashFirstWord) % SPLIT_PRNG_MODULUS;
    if (seed === 0) {
        seed = 1;
    }
    return seed;
}

/**
 * Deterministic word-hiding shuffle for split mnemonic cards.
 * Returns { group: [indexes per card], error: null } or { group: null, error: string }.
 */
function splitPhraseCardGroups(wordCount, hashFirstWord) {
    var left = [];
    for (var i = 0; i < wordCount; i++) {
        left.push(i);
    }
    var group = [[], [], []];
    var groupI = -1;
    var seed = clampSplitPrngSeed(hashFirstWord);
    while (left.length > 0) {
        groupI = (groupI + 1) % 3;
        seed = (seed * SPLIT_PRNG_MULTIPLIER) % SPLIT_PRNG_MODULUS;
        if (seed === 0) {
            return { group: null, error: "Split cards failed: invalid shuffle state" };
        }
        var selected = Math.floor(left.length * (seed - 1) / SPLIT_PRNG_MAX);
        if (selected < 0 || selected >= left.length) {
            return { group: null, error: "Split cards failed: shuffle index out of range" };
        }
        group[groupI].push(left[selected]);
        left.splice(selected, 1);
    }
    return { group: group, error: null };
}