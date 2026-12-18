import Link from "next/link";
import Frame from "../frame";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const path = (await params).path ?? [];
  const demo = path[0] === "demo";
  const tab = path[demo ? 1 : 0] ?? "overview";
  return (
    <Frame demo={demo} tab={tab}>
      {demo ? (
        <section>
          <h2>Sample holdings</h2>
          <strong className="total">₹1,00,000.00</strong>
          <p>Example Industries · ₹50,000</p>
          <p>Fixed deposit · ₹30,000</p>
          <p>Gold · ₹20,000</p>
        </section>
      ) : (
        <section>
          <h2>Start your portfolio</h2>
          <p>Keep investments together, from shares to fixed deposits.</p>
          <Link className="primary" href="/settings">
            Add my first investment
          </Link>{" "}
          <Link href="/settings">Import CSV</Link>{" "}
          <Link href="/demo">Explore a sample</Link>
        </section>
      )}
    </Frame>
  );
}
