import type { Bar } from "./market";
export function fictional(symbol = "EXAMPLE", count = 1400): Bar[] {
  const seed = symbol.charCodeAt(0) - 69,
    rows: Bar[] = [];
  for (let i = 0; rows.length < count; i++) {
    const date = new Date(Date.UTC(2026, 2, 31 - i));
    if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;
    const n = rows.length,
      x =
        500 +
        seed * 5 -
        0.13 * n +
        Math.sin(n * 0.15) * 11 +
        Math.sin(n * 0.61) * 4;
    const open = x + Math.cos(n * 3) * 4,
      close = x + Math.sin(n * 1.6) * 3;
    rows.unshift({
      date: date.toISOString().slice(0, 10),
      open,
      close,
      high: Math.max(open, close) + 2,
      low: Math.min(open, close) - 2,
      volume: Math.round(10000 + 3000 * Math.cos(n)),
      complete: true,
    });
  }
  return rows;
}
