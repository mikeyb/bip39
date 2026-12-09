/*
 * Rough offline crack-time estimate (replaces zxcvbn for entropy UI only).
 * Assumes ~1e10 guesses/sec against the filtered entropy string's bit strength.
 */
(function (global) {
  "use strict";

  var HASH_RATE = 1e10;

  function formatSeconds(seconds) {
    if (!isFinite(seconds) || seconds <= 0) {
      return "instant";
    }
    var units = [
      { label: "centuries", secs: 60 * 60 * 24 * 365.25 * 100 },
      { label: "years", secs: 60 * 60 * 24 * 365.25 },
      { label: "months", secs: 60 * 60 * 24 * 30.44 },
      { label: "days", secs: 60 * 60 * 24 },
      { label: "hours", secs: 60 * 60 },
      { label: "minutes", secs: 60 },
      { label: "seconds", secs: 1 },
    ];
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (seconds >= u.secs) {
        var n = seconds / u.secs;
        var rounded = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
        return rounded + " " + u.label;
      }
    }
    return "less than a second";
  }

  function weakPatternWarning(text) {
    if (!text || text.length < 4) {
      return "";
    }
    if (/^(.)\1{5,}$/.test(text)) {
      return "repeated characters";
    }
    if (/^(012|123|234|345|456|567|678|789|890)+/.test(text)) {
      return "sequential digits";
    }
  return "";
  }

  global.estimateEntropyCrackTime = function (filteredEntropyBits, filteredJoin) {
    var bits = Math.max(0, Number(filteredEntropyBits) || 0);
    var guesses = Math.pow(2, bits);
    var seconds = guesses / HASH_RATE;
    var display = formatSeconds(seconds);
    var warning = weakPatternWarning(filteredJoin || "");
    if (bits > 0 && bits < 128) {
      warning = warning ? warning + "; low bit entropy" : "low bit entropy";
    }
    return { display: display, warning: warning };
  };
})(typeof window !== "undefined" ? window : globalThis);