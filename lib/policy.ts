export type Scope = "market" | "news" | "research" | "advice";
export type Approval = {
  scope: Scope;
  operator: string;
  evidence: string;
  reviewed: string;
  expires: string;
  approved: boolean;
};
export function allowed(
  scope: Scope,
  records: Approval[],
  now: string,
  kill = true,
) {
  if (kill) return false;
  return records.some(
    (r) =>
      r.scope === scope &&
      r.approved &&
      r.operator &&
      r.evidence &&
      r.reviewed <= now &&
      r.expires > now,
  );
}
export function factual(input: { name: string; isin: string }) {
  return { name: input.name, isin: input.isin };
}
