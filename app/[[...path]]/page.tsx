import Frame from "../frame";
import { Access, Settings } from "../access";
import { identity, auth, google } from "@/lib/auth";
import { privateData } from "@/lib/storage";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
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
      ) : demo ? (
        <section>
          <h2>Sample holdings</h2>
          <strong className="total">₹1,00,000.00</strong>
          <p>Example Industries · ₹50,000</p>
          <p>Fixed deposit · ₹30,000</p>
          <p>Gold · ₹20,000</p>
        </section>
      ) : (
        <section>No investments yet.</section>
      )}
    </Frame>
  );
}
