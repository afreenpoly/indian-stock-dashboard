import { writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { fictional } from "../lib/fixtures";
import { strategies } from "../lib/decision";
import { replay, momentum, calibration } from "../lib/replay";
const bars = fictional("EXAMPLE", 800);
const windows = [
  ["development", 60, 320],
  ["validation", 320, 480],
  ["walk-forward", 480, 640],
  ["untouched", 640, 800],
] as const;
const runs = windows.flatMap(([window, start, end]) =>
  strategies.flatMap((strategy) =>
    [1, 2].map((fee) => ({
      window,
      fee,
      ...replay(bars, strategy, start, end, fee),
    })),
  ),
);
const universe = ["EXAMPLE", "RIVER", "ORCHID"].map((id) => ({
  id,
  joined: "2020-01-01",
  series: fictional(id, 800),
}));
const report = {
  version: "fictional-v1",
  digest: createHash("sha256").update(JSON.stringify(universe)).digest("hex"),
  limitations:
    "Synthetic, fixed membership, no dividends or delistings. Survivorship bias. Fictional flat rupee fees per unit, 10 bps slippage per side. Ten-session limit, next open only, stop first on ambiguous bars. Turnover counts sides. Uncertainty too high for predictions. No licensed total return benchmark.",
  runs,
  momentum: momentum(universe, bars),
  prediction: calibration([], 0.5),
};
mkdirSync("docs", { recursive: true });
writeFileSync("docs/replay.json", JSON.stringify(report, null, 2) + "\n");
console.log(
  "Synthetic replay only",
  runs.length,
  "runs",
  report.prediction.estimate,
);
