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
  const s = demo ? null : await identity();
  const data = s ? await privateData(s.user.id, async (_, rows) => rows) : [];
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
      ) : tab === "research" ? (
        <SearchResults
          demo={demo}
          q={(await searchParams).q ?? ""}
          id={path[2]}
        />
      ) : (
        <section>
          {demo ? "Sample holdings · ₹1,00,000.00" : "No investments yet."}
        </section>
      )}
    </Frame>
  );
}
