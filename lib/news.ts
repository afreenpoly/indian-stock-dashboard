import { z } from "zod";
export const story = z.object({
  title: z.string().min(1).max(600),
  url: z.url(),
  publishedAt: z.iso.datetime({ offset: true }),
  source: z.object({ name: z.string().max(150) }),
});
export type Story = z.infer<typeof story>;
export function canonical(input: string) {
  const url = new URL(input);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !url.hostname.includes(".") ||
    /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(
      url.hostname,
    )
  )
    throw Error("Invalid article URL");
  url.hash = "";
  for (const k of [...url.searchParams.keys()])
    if (/^(utm_|fbclid|gclid)/i.test(k)) url.searchParams.delete(k);
  url.searchParams.sort();
  return url.href;
}
export function dedupe(items: Story[]) {
  const urls = new Map<string, Story>(),
    titles = new Map<string, number>();
  for (const item of items.sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  )) {
    let url: string;
    try {
      url = canonical(item.url);
    } catch {
      continue;
    }
    const title = item.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""),
      time = Date.parse(item.publishedAt);
    if (
      urls.has(url) ||
      Math.abs((titles.get(title) ?? -Infinity) - time) < 21600000
    )
      continue;
    titles.set(title, time);
    urls.set(url, { ...item, url });
  }
  return [...urls.values()];
}
export const topics = [
  "Earnings",
  "Dividends",
  "Management",
  "Regulatory",
  "Contracts",
  "Other",
];
export function topic(title: string) {
  return (
    topics[
      [
        /earnings|profit|result/i,
        /dividend/i,
        /appoint|director|ceo/i,
        /regulat|sebi/i,
        /contract|order/i,
        /./,
      ].findIndex((r) => r.test(title))
    ] ?? "Other"
  );
}
export async function everything(
  key: string,
  names: string[],
  from: string,
  to: string,
  reserve: () => Promise<boolean>,
) {
  const aliases = names.filter((n) => n.length >= 5 && !/["()]/.test(n));
  if (!aliases.length) throw Error("Missing verified issuer name");
  const q = aliases.map((n) => '"' + n + '"').join(" OR ");
  if (q.length > 500) throw Error("Split query");
  const items: Story[] = [];
  for (let page = 1; page <= 5; page++) {
    const params = new URLSearchParams({
      q,
      from,
      to,
      sortBy: "publishedAt",
      language: "en",
      pageSize: "100",
      page: String(page),
    });
    let result;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!(await reserve())) throw Error("Daily quota exhausted");
      const r = await fetch("https://newsapi.org/v2/everything?" + params, {
        headers: { "X-Api-Key": key },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      if (r.ok) {
        result = await r.json();
        break;
      }
      if (r.status === 429 || r.status < 500) throw Error("Provider refused");
      await new Promise((resolve) => setTimeout(resolve, 200 * 2 ** attempt));
    }
    if (result?.status !== "ok" || !Array.isArray(result.articles))
      throw Error("Provider error");
    for (const raw of result.articles) {
      const parsed = story.safeParse(raw);
      if (
        parsed.success &&
        aliases.some((a) =>
          (raw.title + " " + (raw.description ?? ""))
            .toLowerCase()
            .includes(a.toLowerCase()),
        )
      )
        items.push(parsed.data);
    }
    if (result.totalResults <= page * 100) return dedupe(items);
  }
  throw Error("Pagination incomplete");
}
export function crossed(
  before: number,
  after: number,
  threshold: number,
  muted = false,
) {
  return (
    !muted &&
    ((before < threshold && after >= threshold) ||
      (before > threshold && after <= threshold))
  );
}
