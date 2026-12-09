"use strict";
var __entropyCrackExports = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/mnemonic/entropy-crack-time.mjs
  var entropy_crack_time_exports = {};
  __export(entropy_crack_time_exports, {
    effectiveEntropyBits: () => effectiveEntropyBits,
    estimateEntropyCrackTime: () => estimateEntropyCrackTime,
    formatCenturiesFromLog10Seconds: () => formatCenturiesFromLog10Seconds,
    formatCrackTimeFromBits: () => formatCrackTimeFromBits,
    formatSeconds: () => formatSeconds,
    isFullySequentialDigits: () => isFullySequentialDigits,
    log10SecondsFromBits: () => log10SecondsFromBits,
    patternWarnings: () => patternWarnings,
    runLengthSymbolCount: () => runLengthSymbolCount,
    secondsFromBits: () => secondsFromBits,
    shortestRepeatingPeriod: () => shortestRepeatingPeriod,
    uniqueSymbolCount: () => uniqueSymbolCount
  });
  var HASH_RATE = 1e10;
  var LOG10_2 = Math.log10(2);
  var LOG10_SECONDS_PER_CENTURY = Math.log10(60 * 60 * 24 * 365.25 * 100);
  var NO_USABLE_ENTROPY_WARNING = "no usable entropy (all repeated or predictable)";
  function shortestRepeatingPeriod(text) {
    if (!text) {
      return 0;
    }
    for (let p = 1; p <= text.length; p++) {
      if (text.length % p !== 0) {
        continue;
      }
      let ok = true;
      for (let i = p; i < text.length; i++) {
        if (text[i] !== text[i % p]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        return p;
      }
    }
    return text.length;
  }
  function runLengthSymbolCount(text) {
    if (!text) {
      return 0;
    }
    let runs = 1;
    for (let i = 1; i < text.length; i++) {
      if (text[i] !== text[i - 1]) {
        runs++;
      }
    }
    return runs;
  }
  function uniqueSymbolCount(text) {
    if (!text) {
      return 0;
    }
    const seen = /* @__PURE__ */ new Set();
    for (const ch of text) {
      seen.add(ch);
    }
    return seen.size;
  }
  function isFullySequentialDigits(text) {
    if (!text || !/^\d+$/.test(text)) {
      return false;
    }
    return /^(012|123|234|345|456|567|678|789|890)+$/.test(text);
  }
  function patternWarnings(text) {
    const warnings = [];
    if (!text || text.length < 4) {
      return warnings;
    }
    if (/^(.)\1+$/.test(text)) {
      warnings.push("repeated characters");
    } else if (/^(.)\1{5,}/.test(text)) {
      warnings.push("repeated characters");
    }
    if (isFullySequentialDigits(text)) {
      warnings.push("sequential digits");
    }
    return warnings;
  }
  function effectiveEntropyBits(rawBits, filteredJoin) {
    const bits = Math.max(0, Number(rawBits) || 0);
    if (!filteredJoin || filteredJoin.length === 0) {
      return bits;
    }
    let effective = bits;
    if (/^(.)\1*$/.test(filteredJoin)) {
      effective = 0;
    }
    const period = shortestRepeatingPeriod(filteredJoin);
    if (period > 0 && period < filteredJoin.length) {
      const periodBits = period / filteredJoin.length * bits;
      effective = Math.min(effective, periodBits);
    }
    const runs = runLengthSymbolCount(filteredJoin);
    const alphabet = Math.max(uniqueSymbolCount(filteredJoin), 1);
    const rleBits = runs * Math.log2(alphabet);
    effective = Math.min(effective, rleBits);
    if (isFullySequentialDigits(filteredJoin)) {
      const seqBits = Math.log2(Math.max(filteredJoin.length + 1, 2));
      effective = Math.min(effective, seqBits);
    }
    return Math.max(0, effective);
  }
  function log10SecondsFromBits(bits) {
    return bits * LOG10_2 - Math.log10(HASH_RATE);
  }
  function secondsFromBits(bits) {
    const b = Math.max(0, Number(bits) || 0);
    if (b === 0) {
      return 0;
    }
    const log10s = log10SecondsFromBits(b);
    if (log10s > 308) {
      return Math.pow(10, 308);
    }
    if (log10s < -3) {
      return Math.pow(10, log10s);
    }
    if (b < 60) {
      const exact = Math.pow(2, b) / HASH_RATE;
      if (isFinite(exact)) {
        return exact;
      }
    }
    return Math.pow(10, log10s);
  }
  function formatSeconds(seconds) {
    if (!isFinite(seconds) || seconds <= 0) {
      return "instant";
    }
    const units = [
      { label: "centuries", secs: 60 * 60 * 24 * 365.25 * 100 },
      { label: "years", secs: 60 * 60 * 24 * 365.25 },
      { label: "months", secs: 60 * 60 * 24 * 30.44 },
      { label: "days", secs: 60 * 60 * 24 },
      { label: "hours", secs: 60 * 60 },
      { label: "minutes", secs: 60 },
      { label: "seconds", secs: 1 }
    ];
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (seconds >= u.secs) {
        const n = seconds / u.secs;
        const rounded = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
        return `${rounded} ${u.label}`;
      }
    }
    return "less than a second";
  }
  function formatCenturiesFromLog10Seconds(log10s) {
    const log10Centuries = log10s - LOG10_SECONDS_PER_CENTURY;
    if (!isFinite(log10Centuries)) {
      return "more than 10^100 centuries";
    }
    if (log10Centuries >= 100) {
      return "more than 10^100 centuries";
    }
    if (log10Centuries >= 6) {
      return `10^${Math.floor(log10Centuries)} centuries`;
    }
    const centuries = Math.pow(10, log10Centuries);
    if (!isFinite(centuries) || centuries <= 0) {
      return `10^${Math.max(0, Math.floor(log10Centuries))} centuries`;
    }
    const rounded = centuries >= 10 ? Math.round(centuries) : Math.round(centuries * 10) / 10;
    return `${rounded} centuries`;
  }
  function formatCrackTimeFromBits(bits) {
    const b = Math.max(0, Number(bits) || 0);
    if (b === 0) {
      return "instant";
    }
    const log10s = log10SecondsFromBits(b);
    if (log10s >= 20) {
      return formatCenturiesFromLog10Seconds(log10s);
    }
    const formatted = formatSeconds(secondsFromBits(b));
    if (formatted.includes("Infinity") || formatted.includes("NaN")) {
      return formatCenturiesFromLog10Seconds(log10s);
    }
    return formatted;
  }
  function estimateEntropyCrackTime(filteredEntropyBits, filteredJoin) {
    const rawBits = Math.max(0, Number(filteredEntropyBits) || 0);
    const join = filteredJoin || "";
    const bits = effectiveEntropyBits(rawBits, join);
    const display = formatCrackTimeFromBits(bits);
    let warning = patternWarnings(join).join("; ");
    if (bits === 0 && (join.length > 0 || rawBits > 0)) {
      warning = warning ? `${NO_USABLE_ENTROPY_WARNING}; ${warning}` : NO_USABLE_ENTROPY_WARNING;
    }
    if (rawBits > 0 && rawBits < 128 && bits > 0) {
      warning = warning ? `${warning}; low bit entropy` : "low bit entropy";
    }
    return { display, warning, effectiveBits: bits };
  }
  return __toCommonJS(entropy_crack_time_exports);
})();

; (function (exports) {
  if (typeof window !== "undefined") {
    window.estimateEntropyCrackTime = exports.estimateEntropyCrackTime;
  }
})(__entropyCrackExports);

