import { expect, it } from "vitest";
import { execute, calibration, rank, replay } from "../lib/replay";
import { fictional } from "../lib/fixtures";
it("no same-close trade and stop first on ambiguity", () => {
  const b = {
    ...fictional("EX", 1)[0],
    date: "2025-01-01",
    close: 500,
    open: 500,
    high: 540,
    low: 480,
  };
  expect(execute(b, [b], 485, 535, 1)).toBeNull();
  expect(execute(b, [{ ...b, date: "2025-01-02" }], 485, 535, 1)).toMatchObject(
    { outcome: "stop", ambiguous: true },
  );
  expect(
    execute(b, [{ ...b, date: "2025-01-02", open: 515 }], 485, 535, 1),
  ).toBeNull();
});
it("truncates at cutoff, ranks only known listings and abstains", () => {
  const series = fictional("EX", 330),
    at = series[300].date;
  const before = replay(series, "Range breakout", 60, 100);
  expect(replay(series.slice(0, 100), "Range breakout", 60, 100)).toEqual(
    before,
  );
  expect(
    rank(
      [
        { id: "EX", joined: "2000-01-01", series },
        { id: "FUTURE", joined: series[301].date, series },
      ],
      at,
    ).map((x) => x.id),
  ).toEqual(["EX"]);
  expect(
    calibration(
      [
        { forecast: 0.5, actual: null },
        { forecast: 0.5, actual: 1 },
      ],
      0.5,
    ),
  ).toMatchObject({
    brier: 0.25,
    reference: 0.25,
    unresolved: 1,
    estimate: "No reliable estimate",
  });
});
