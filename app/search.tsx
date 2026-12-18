import Link from "next/link";
import { lookup, examples } from "@/lib/market";
export function SearchResults({
  demo,
  q,
  id,
}: {
  demo: boolean;
  q: string;
  id?: string;
}) {
  const results = lookup(demo ? examples : [], q);
  return (
    <section>
      <h2>
        {id ? examples.find((x) => x.issuer === id)?.name : "Company search"}
      </h2>
      {demo ? (
        results.length ? (
          results
            .filter((x) => !id || x.issuer === id)
            .map((x) => (
              <p key={x.symbol}>
                <Link href={"/demo/research/" + x.issuer}>{x.name}</Link>{" "}
                {x.exchange} · {x.symbol} · {x.isin}
              </p>
            ))
        ) : (
          <p>No matches. Try EXAMPLE or 800000.</p>
        )
      ) : (
        <p>
          Licensed company search is disabled. Use manual holdings or{" "}
          <Link href="/demo/research">explore fictional companies</Link>.
        </p>
      )}
    </section>
  );
}
