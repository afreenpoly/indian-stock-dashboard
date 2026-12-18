import { D } from "./ledger";
import type { Asset } from "./assets";
import { xirr } from "./analytics";
export function bondSchedule(a: Asset) {
  if (
    !a.regularCoupons ||
    a.family !== "Bond" ||
    !a.face ||
    !a.maturity ||
    !a.mark ||
    a.rate === "" ||
    a.maturity <= a.asOf ||
    a.type === "Floating rate" ||
    a.type === "SGB" ||
    (a.quote === "Clean" && a.accrued === "")
  )
    return null;
  const redemption = new D(a.face).mul(a.units);
  const coupon = redemption.mul(a.rate).div(100).div(a.periods);
  const gross = new D(a.mark)
    .mul(a.units)
    .plus(a.quote === "Clean" ? a.accrued : 0);
  if (!gross.gt(0) || !redemption.gt(0)) return null;
  const dates: { date: string; value: number }[] = [];
  const m = new Date(a.maturity);
  for (let i = 0; i < 1200; i++) {
    const day = new Date(
      Date.UTC(m.getUTCFullYear(), m.getUTCMonth() - i * (12 / +a.periods), 1),
    );
    const last = new Date(
      Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0),
    );
    day.setUTCDate(Math.min(last.getUTCDate(), m.getUTCDate()));
    const date = day.toISOString().slice(0, 10);
    if (date <= a.asOf) {
      if (!dates.length) return null;
      const flows = [
        { date: a.asOf, value: -gross.toNumber() },
        ...dates.reverse(),
      ];
      const yieldRate = xirr(flows);
      return { flows, yieldRate };
    }
    if (i === 0 || coupon.gt(0))
      dates.push({
        date,
        value: coupon.plus(i === 0 ? redemption : 0).toNumber(),
      });
  }
  return null;
}
