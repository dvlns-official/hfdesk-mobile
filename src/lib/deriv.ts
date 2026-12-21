// Deriv-first symbol quick-picks. `value` matches how symbols are stored in the
// trades table (e.g. "Volatility 25 (1s) Index").
export const DERIV_SYMBOLS: { label: string; value: string }[] = [
  { label: "V25 (1s)", value: "Volatility 25 (1s) Index" },
  { label: "V25", value: "Volatility 25 Index" },
  { label: "V75", value: "Volatility 75 Index" },
  { label: "V100", value: "Volatility 100 Index" },
  { label: "V50", value: "Volatility 50 Index" },
  { label: "V10", value: "Volatility 10 Index" },
  { label: "Step", value: "Step Index" },
  { label: "Boom 1000", value: "Boom 1000 Index" },
  { label: "Crash 1000", value: "Crash 1000 Index" },
  { label: "Jump 50", value: "Jump 50 Index" },
];

// Parse a user-typed number. Returns null for empty, NaN for invalid.
export function parseNum(s: string): number | null {
  const t = s.trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}
