"use client";
import { useEffect, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  LineSeries,
  HistogramSeries,
  createSeriesMarkers,
} from "lightweight-charts";
import { fictional } from "@/lib/fixtures";
import { weekly, examples } from "@/lib/market";
import { candle, studies, zones } from "@/lib/studies";
import { money } from "@/lib/format";
const ranges = {
  "1M": 22,
  "3M": 65,
  "6M": 130,
  "1Y": 260,
  "5Y": 1300,
  Max: 9999,
};
export function Chart({
  symbol,
  children,
}: {
  symbol: string;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null),
    [mode, setMode] = useState("Candles"),
    [interval, period] = useState("Daily"),
    [range, zoom] = useState<keyof typeof ranges>("6M"),
    [study, panel] = useState("Volume"),
    [selected, select] = useState(""),
    [horizon, choose] = useState("Swing trade");
  const all = fictional(symbol),
    bars =
      interval === "Daily"
        ? all
        : weekly(
            all,
            all.map((b) => ({
              date: b.date,
              publish: b.date,
              weekEnds: new Date(b.date).getUTCDay() === 5,
            })),
          );
  const s = studies(bars),
    latest = bars.at(-1)!,
    prior = bars.at(-2)!,
    picked = bars.findIndex((b) => b.date === selected),
    pattern = candle(picked >= 0 ? bars.slice(0, picked + 1) : bars);
  const name = examples.find((x) => x.issuer === symbol)?.name;
  useEffect(() => {
    if (!ref.current) return;
    const all = fictional(symbol),
      b =
        interval === "Daily"
          ? all
          : weekly(
              all,
              all.map((x) => ({
                date: x.date,
                publish: x.date,
                weekEnds: new Date(x.date).getUTCDay() === 5,
              })),
            );
    const count = Math.ceil(ranges[range] / (interval === "Daily" ? 1 : 5)),
      visible = b.slice(-count),
      s = studies(b);
    const chart = createChart(ref.current, {
      autoSize: true,
      layout: { textColor: "#526360", attributionLogo: true },
      grid: { vertLines: { visible: false }, horzLines: { color: "#edf1ef" } },
      timeScale: { borderVisible: false },
      rightPriceScale: { borderVisible: false },
    });
    const price =
      mode === "Candles"
        ? chart.addSeries(CandlestickSeries, {
            upColor: "#16665a",
            downColor: "#b35844",
            borderVisible: false,
            wickUpColor: "#16665a",
            wickDownColor: "#b35844",
          })
        : chart.addSeries(LineSeries, { color: "#16665a", lineWidth: 2 });
    price.setData(visible.map((x) => ({ ...x, time: x.date, value: x.close })));
    const markers = visible.flatMap((x, i) => {
      const p = candle(b.slice(0, b.length - visible.length + i + 1));
      return p && !["Doji", "Spinning top"].includes(p.name)
        ? [
            {
              time: x.date,
              position: "aboveBar" as const,
              shape: "circle" as const,
              color: "#805729",
              text: "•",
            },
          ]
        : [];
    });
    createSeriesMarkers(price, markers);
    chart.subscribeClick((e) => {
      if (e.time) select(String(e.time));
    });
    function line(values: number[], colour: string) {
      const a = values.slice(-count);
      chart.addSeries(LineSeries, { color: colour, lineWidth: 1 }, 1).setData(
        a.map((v, i) => ({
          time: b[b.length - a.length + i].date,
          value: v,
        })),
      );
    }
    if (study === "Volume")
      chart
        .addSeries(
          HistogramSeries,
          { color: "#8ab8ac", priceFormat: { type: "volume" } },
          1,
        )
        .setData(visible.map((x) => ({ time: x.date, value: x.volume })));
    if (study === "RSI") line(s.rsis, "#73559f");
    if (study === "MACD") {
      line(s.macds, "#16665a");
      line(s.signals, "#b35844");
    }
    chart.panes()[1]?.setHeight(88);
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [symbol, interval, mode, range, study]);
  return (
    <>
      <section>
        <h2>
          {name} · NSE {symbol}
        </h2>
        <strong className="total">{money(latest.close)}</strong>
        <p>
          {latest.close >= prior.close ? "Up" : "Down"}{" "}
          {money(Math.abs(latest.close - prior.close))} · {latest.date} ·
          Fictional EOD series · Frozen
        </p>
        <div className="row">
          {["Swing trade", "Long-term investment"].map((h) => (
            <button
              key={h}
              aria-pressed={horizon === h}
              className={horizon === h ? "primary" : ""}
              onClick={() => choose(h)}
            >
              {h}
            </button>
          ))}
          <a href="#watch">☆ Watch</a>
        </div>
        <p>
          {horizon === "Swing trade"
            ? "Compare the latest close with earlier sessions. A single candle cannot confirm a reversal."
            : "Start with business quality, cash generation and valuation. Daily moves alone cannot settle a long-term thesis."}
        </p>
        <div className="row">
          <select
            aria-label="Chart style"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option>Candles</option>
            <option>Line</option>
          </select>
          <select
            aria-label="Interval"
            value={interval}
            onChange={(e) => period(e.target.value)}
          >
            <option>Daily</option>
            <option>Weekly</option>
          </select>
          <select
            aria-label="Range"
            value={range}
            onChange={(e) => zoom(e.target.value as typeof range)}
          >
            {Object.keys(ranges).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Study"
            value={study}
            onChange={(e) => panel(e.target.value)}
          >
            <option>Volume</option>
            <option>RSI</option>
            <option>MACD</option>
          </select>
        </div>
        <div ref={ref} style={{ height: 365 }} />
        <small>
          TradingView Lightweight Charts™ Copyright (с) 2025{" "}
          <a href="https://www.tradingview.com/">TradingView, Inc.</a>
        </small>
        <label>
          Inspect candle
          <select
            value={picked >= 0 ? selected : latest.date}
            onChange={(e) => select(e.target.value)}
          >
            {bars
              .slice(-300)
              .reverse()
              .map((x) => (
                <option key={x.date}>{x.date}</option>
              ))}
          </select>
        </label>
        {[bars[picked] ?? latest].map((x) => (
          <p key={x.date}>
            {x.date} · Open {money(x.open)} · High {money(x.high)} · Low{" "}
            {money(x.low)} · Close {money(x.close)} · Volume {x.volume}
          </p>
        ))}
        {pattern && (
          <p>
            {pattern.name} · {pattern.status} · Body{" "}
            {(pattern.measurements.ratio * 100).toFixed(1)}% of range. Context
            uses the five prior candles.
          </p>
        )}
      </section>
      {children}
      <section>
        <details>
          <summary>
            Technical indicators · {interval} · {latest.date}
          </summary>
          {Object.entries({
            EMA20: s.ema20,
            EMA50: s.ema50,
            SMA200: s.sma200,
            RSI14: s.rsi,
            MACD: s.macd,
            Signal: s.signal,
            ATR14: s.atr,
            ADX14: s.adx,
            "+DI": s.plusDI,
            "−DI": s.minusDI,
            "Relative volume": s.relative,
          }).map(([k, v]) => (
            <p key={k}>
              {k} · {v?.toFixed(2) ?? "Insufficient history"}
            </p>
          ))}
          <p>
            Wilder RSI measures recent gains relative to losses. A flat series
            reads 50. Readings above 70 or below 30 can persist. MACD uses
            SMA-seeded EMA12 minus EMA26 with EMA9 signal. Latest crossover ·{" "}
            {s.cross ?? "None"}. Repeated crossings can be noise.
          </p>
          <p>
            ATR measures typical range including gaps. ADX measures strength.
            Relative volume compares the latest bar to ten previous bars.
            Bollinger bands use 20 closes and two population standard
            deviations. {s.bands?.map((x) => x.toFixed(2)).join(" / ")}
          </p>
          {zones(bars, (s.atr ?? 0) / 2)
            .filter((x) => x.established)
            .slice(-5)
            .map((z) => (
              <p key={z.known + z.kind}>
                Repeated {z.kind} · {money(z.low)} to {money(z.high)} ·{" "}
                {z.dates.join(", ")} · known {z.known}
              </p>
            ))}
        </details>
      </section>
    </>
  );
}
