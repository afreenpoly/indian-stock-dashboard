import { Strategies } from "../strategy";
import { Alerts } from "../alerts";
import { Licensed } from "../licensed";
import { Simulation } from "../simulation";
import { Fundamentals } from "../fundamentals";
import { Stories } from "../stories";
import { indiaToday } from "@/lib/format";
import { Chart } from "../chart";
import { Notes } from "../notes";
import { examples } from "@/lib/market";
import { Overview } from "../overview";
import { Portfolio } from "../portfolio";
import { sample } from "@/lib/demo";
import { SearchResults } from "../search";
import Frame from "../frame";
import { Access, Settings } from "../access";
import { identity, auth, google } from "@/lib/auth";
import { privateData } from "@/lib/storage";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const path = (await params).path ?? [];
  const demo = path[0] === "demo";
  const tab = path[demo ? 1 : 0] ?? "overview";
  const symbol =
    demo && examples.some((x) => x.issuer === path[2]) ? path[2] : null;
  const s = demo ? null : await identity();
  const data = s
    ? await privateData(s.user.id, async (_, rows) => rows)
    : demo
      ? sample()
      : [];
  return (
    <Frame demo={demo} tab={tab}>
      {!s && !demo ? (
        <Access ready={!!auth} google={google} settings={tab === "settings"} />
      ) : tab === "settings" ? (
        s ? (
          <Settings
            email={s.user.email}
            name={String(
              data.find((x) => x.kind === "settings")?.body.name ?? s.user.name,
            )}
          />
        ) : (
          <section>Settings are available after sign-in.</section>
        )
      ) : tab === "watchlist" ? (
        <>
          {s && <Alerts owner={s.user.id} />}
          <Notes data={data} demo={demo} />
          <Notes data={data} demo={demo} category="thesis" />
          <Notes data={data} demo={demo} category="journal" />
        </>
      ) : tab === "research" && s ? (
        <Licensed
          q={String((await searchParams).q ?? "")}
          id={path[1]}
          data={data}
        />
      ) : tab === "research" && symbol ? (
        <>
          <Chart symbol={symbol}>
            <Stories symbol={symbol} />
          </Chart>
          <Strategies symbol={symbol} />
          <Simulation scenario={(await searchParams).scenario} />
          <Fundamentals />
          <Notes data={[]} company={symbol} demo category="thesis" />
          <div id="watch">
            <Notes data={[]} demo company={symbol} />
          </div>
        </>
      ) : tab === "research" ? (
        <SearchResults
          demo={demo}
          q={(await searchParams).q ?? ""}
          id={path[2]}
        />
      ) : tab === "portfolio" ? (
        <Portfolio
          data={data}
          demo={demo}
          add={!!(await searchParams).add}
          filter={(await searchParams).filter ?? ""}
        />
      ) : (
        <Overview today={indiaToday()} rows={data} demo={demo} />
      )}
    </Frame>
  );
}
