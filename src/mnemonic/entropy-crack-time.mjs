/** Offline crack-time estimate from filtered entropy (UI only). */

const HASH_RATE = 1e10;
const LOG10_2 = Math.log10(2);
const LOG10_SECONDS_PER_CENTURY = Math.log10(60 * 60 * 24 * 365.25 * 100);
const NO_USABLE_ENTROPY_WARNING = "no usable entropy (all repeated or predictable)";

export function shortestRepeatingPeriod(text) {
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

export function runLengthSymbolCount(text) {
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

export function uniqueSymbolCount(text) {
  if (!text) {
    return 0;
  }
  const seen = new Set();
  for (const ch of text) {
    seen.add(ch);
  }
  return seen.size;
}

export function isFullySequentialDigits(text) {
  if (!text || !/^\d+$/.test(text)) {
    return false;
  }
  return /^(012|123|234|345|456|567|678|789|890)+$/.test(text);
}

export function patternWarnings(text) {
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

export function effectiveEntropyBits(rawBits, filteredJoin) {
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
    const periodBits = (period / filteredJoin.length) * bits;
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

export function log10SecondsFromBits(bits) {
  return bits * LOG10_2 - Math.log10(HASH_RATE);
}

export function secondsFromBits(bits) {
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

export function formatSeconds(seconds) {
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
    { label: "seconds", secs: 1 },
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

export function formatCenturiesFromLog10Seconds(log10s) {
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

export function formatCrackTimeFromBits(bits) {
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

export function estimateEntropyCrackTime(filteredEntropyBits, filteredJoin) {
  const rawBits = Math.max(0, Number(filteredEntropyBits) || 0);
  const join = filteredJoin || "";
  const bits = effectiveEntropyBits(rawBits, join);
  const display = formatCrackTimeFromBits(bits);
  let warning = patternWarnings(join).join("; ");
  if (bits === 0 && (join.length > 0 || rawBits > 0)) {
    warning = warning
      ? `${NO_USABLE_ENTROPY_WARNING}; ${warning}`
      : NO_USABLE_ENTROPY_WARNING;
  }
  if (rawBits > 0 && rawBits < 128 && bits > 0) {
    warning = warning ? `${warning}; low bit entropy` : "low bit entropy";
  }
  return { display, warning, effectiveBits: bits };
}