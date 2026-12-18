export type Report = {
  period: string;
  known: string;
  revenue: number;
  pat: number;
  shares: number;
  ebit: number;
  cfo: number;
  capex: number;
  depreciation: number;
  equity: number;
  debt: number;
  interest: number;
  inventory: number;
  receivables: number;
  cash: number;
  assets: number;
  otherLiabilities: number;
  openingCash: number;
  financing: number;
  investing: number;
};
const ratio = (n: number, d: number) => (d > 0 ? n / d : null);
export function ratios(r: Report, price: number, days = 365) {
  const cap = r.shares * price;
  return {
    EPS: ratio(r.pat, r.shares),
    margin: ratio(r.ebit, r.revenue),
    cashConversion: ratio(r.cfo, r.pat),
    freeCashFlow: r.cfo - r.capex,
    roe: ratio(r.pat, r.equity),
    roce: ratio(r.ebit, r.debt + r.equity),
    debtEquity: ratio(r.debt, r.equity),
    coverage: ratio(r.ebit, r.interest),
    inventorySalesDays: ratio(days * r.inventory, r.revenue),
    receivableDays: ratio(days * r.receivables, r.revenue),
    netMargin: ratio(r.pat, r.revenue),
    turnover: ratio(r.revenue, r.assets),
    leverage: ratio(r.assets, r.equity),
    pe: ratio(cap, r.pat),
    pb: ratio(cap, r.equity),
    evEbitda: ratio(cap + r.debt - r.cash, r.ebit + r.depreciation),
  };
}
export const available = (reports: Report[], asOf: string) =>
  reports
    .filter((r) => r.known <= asOf)
    .sort(
      (a, b) =>
        a.period.localeCompare(b.period) || a.known.localeCompare(b.known),
    )
    .filter((r, i, a) => r.period !== a[i + 1]?.period);
export const assumptions = {
  growth: 0.08,
  margin: 0.2,
  tax: 0.25,
  capex: 0.05,
  dep: 0.03,
  wc: 0.1,
  wacc: 0.11,
  g: 0.04,
  claims: 0,
};
export function dcf(
  r: Report,
  a: typeof assumptions,
  price: number,
  industry = "industrial",
) {
  if (
    industry !== "industrial" ||
    !Object.values(a).every(Number.isFinite) ||
    a.wacc <= a.g ||
    a.g < 0 ||
    a.g > 0.08 ||
    a.wacc <= 0 ||
    a.growth <= -1 ||
    a.tax < 0 ||
    a.tax > 1 ||
    r.shares <= 0 ||
    r.revenue <= 0 ||
    Math.abs(r.assets - r.debt - r.equity - r.otherLiabilities) > 0.001 ||
    Math.abs(r.cash - r.openingCash - r.cfo - r.investing - r.financing) > 0.001
  )
    return null;
  let revenue = r.revenue,
    pv = 0;
  const plan = [];
  for (let t = 1; t <= 6; t++) {
    const previous = revenue;
    revenue *= 1 + (t === 6 ? a.g : a.growth);
    const ebit = revenue * a.margin,
      dep = revenue * a.dep,
      capex = revenue * a.capex,
      delta = (revenue - previous) * a.wc,
      fcff = ebit * (1 - a.tax) + dep - capex - delta;
    plan.push({ t, revenue, ebit, dep, capex, delta, fcff });
    if (t <= 5) pv += fcff / (1 + a.wacc) ** t;
  }
  if (plan[5].fcff <= 0) return null;
  const terminal = plan[5].fcff / (a.wacc - a.g) / (1 + a.wacc) ** 5,
    enterprise = pv + terminal,
    equity = enterprise - r.debt + r.cash - a.claims,
    value = equity / r.shares;
  if (!(value > 0 && enterprise > 0 && Number.isFinite(value))) return null;
  return {
    plan,
    enterprise,
    equity,
    value,
    terminalShare: terminal / enterprise,
    safety: (value - price) / value,
  };
}
export function sampleReports(quarterly = false, scale = 1): Report[] {
  return Array.from({ length: quarterly ? 8 : 5 }, (_, i) => {
    const date = new Date(
      Date.UTC(quarterly ? 2024 : 2021 + i, quarterly ? 3 * i + 3 : 3, 0),
    );
    const period = date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() + 35);
    const revenue = (quarterly ? 600 + 20 * i : 2000 + 200 * i) * scale,
      pat = revenue * 0.12,
      cfo = pat * (i >= 4 ? 0.78 : 1.1),
      investing = -revenue * 0.05;
    return {
      period,
      known: date.toISOString().slice(0, 10),
      revenue,
      pat,
      shares: 10,
      ebit: revenue * 0.2,
      cfo,
      capex: -investing,
      depreciation: revenue * 0.03,
      equity: 1600,
      debt: 300,
      interest: quarterly ? 6 : 24,
      inventory: 180,
      receivables: 200 + i * 55,
      cash: 200,
      assets: 2200,
      otherLiabilities: 300,
      openingCash: 180,
      financing: 20 - cfo - investing,
      investing,
    };
  });
}
