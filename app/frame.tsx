"use client";
import Link from "next/link";
import {
  LayoutDashboard,
  Wallet,
  ChartCandlestick,
  Star,
  Settings,
  Plus,
  Search,
  Layers,
} from "lucide-react";
const items = [
  ["Overview", LayoutDashboard],
  ["Portfolio", Wallet],
  ["Research", ChartCandlestick],
  ["Watchlist", Star],
] as const;
export default function Frame({
  demo,
  tab,
  children,
}: {
  demo: boolean;
  tab: string;
  children: React.ReactNode;
}) {
  const base = demo ? "/demo" : "";
  return (
    <>
      <aside>
        <Link className="brand" href={base || "/"}>
          <Layers />
          Kosha
        </Link>
        <nav>
          {items.map(([name, Icon]) => (
            <Link
              aria-current={tab === name.toLowerCase() ? "page" : undefined}
              key={name}
              href={base + "/" + name.toLowerCase()}
            >
              <Icon size={19} />
              {name}
            </Link>
          ))}
        </nav>
      </aside>
      <main>
        <header>
          <form action={base + "/research"}>
            <Search size={18} />
            <input
              aria-label="Search companies"
              name="q"
              placeholder="Search companies or ISIN"
            />
          </form>
          <Link className="primary" href={base + "/portfolio?add=1"}>
            <Plus size={17} /> <span>Add investment</span>
          </Link>
          <Link aria-label="Account settings" href={base + "/settings"}>
            <Settings size={20} />
          </Link>
        </header>
        {demo && (
          <div className="notice">
            Fictional sample · Changes are temporary{" "}
            <Link href="/">Exit sample</Link>
          </div>
        )}
        <h1>{tab.slice(0, 1).toUpperCase() + tab.slice(1)}</h1>
        {children}
      </main>
    </>
  );
}
