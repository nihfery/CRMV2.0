"use client";

import { useEffect, useRef, useState } from "react";
import { compact, money } from "./metrics";

type Point = { x: number; y: number };
type Month = { label: string; value: number };

function curve(points: Point[]) {
  if (!points.length) return "";
  let d = "M" + points[0].x + " " + points[0].y;
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1];
    const b = points[index];
    const prev = points[Math.max(0, index - 2)];
    const next = points[Math.min(points.length - 1, index + 1)];
    d +=
      " C " +
      [
        a.x + (b.x - prev.x) / 6,
        a.y + (b.y - prev.y) / 6,
        b.x - (next.x - a.x) / 6,
        b.y - (next.y - a.y) / 6,
        b.x,
        b.y,
      ].join(" ");
  }
  return d;
}

function tickStep(maximum: number) {
  const rough = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const scale = [1, 2, 5, 10].find((n) => n * magnitude >= rough) ?? 10;
  return magnitude * scale;
}

export function ChartLegend({
  alternate = "Target",
  forecast = false,
}: {
  alternate?: string;
  forecast?: boolean;
}) {
  return (
    <div className="in-chart-legend">
      <span>
        <i />
        {forecast ? "Weighted" : "Won"}
      </span>
      <span>
        <i className={forecast ? "in-dot-soft" : "in-dot-target"} />
        {alternate}
      </span>
    </div>
  );
}

export function WonChart({
  months,
  target,
  height = 250,
  label,
}: {
  months: Month[];
  target: number;
  height?: number;
  label: string;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(620);
  const [selection, setSelection] = useState(months.length - 2);
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(140, entry.contentRect.width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const xStart = 44;
  const xEnd = width - 10;
  const bottom = height - 28;
  const top = 16;
  const step = tickStep(Math.max(target, ...months.map((month) => month.value)));
  const max = step * 4;
  const y = (v: number) => bottom - (v / max) * (bottom - top);
  const x = (i: number) => xStart + (i / Math.max(1, months.length - 1)) * (xEnd - xStart);
  const points = months.map((month, i) => ({ x: x(i), y: y(month.value) }));
  const line = curve(points);
  const mid = Math.max(0, Math.min(months.length - 1, selection));
  const selected = months[mid];
  const labelCount = width < 480 ? 4 : 6;
  const interval = Math.max(1, Math.floor(months.length / labelCount));

  return (
    <div
      ref={outer}
      className="in-line-chart"
      style={{ height }}
      role="img"
      aria-label={label}
      tabIndex={0}
      onPointerMove={(event) => {
        const pointer = event.clientX - event.currentTarget.getBoundingClientRect().left;
        setSelection(
          Math.round(
            Math.max(0, Math.min(1, (pointer - xStart) / (xEnd - xStart))) * (months.length - 1),
          ),
        );
      }}
      onKeyDown={(event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? months.length - 1
              : mid + (event.key === "ArrowRight" ? 1 : -1);
        setSelection(Math.max(0, Math.min(months.length - 1, next)));
      }}
    >
      <svg width="100%" height={height} viewBox={"0 0 " + width + " " + height} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line
              className="in-chart-grid"
              x1={xStart}
              x2={xEnd}
              y1={y(i * step)}
              y2={y(i * step)}
            />
            <text x="0" y={y(i * step) + 4}>
              {compact(i * step)}
            </text>
          </g>
        ))}
        <path
          className="in-chart-area"
          d={line + " L" + xEnd + " " + bottom + " L" + xStart + " " + bottom + " Z"}
        />
        <path className="in-chart-line" pathLength="1" d={line} />
        <line className="in-chart-target" x1={xStart} x2={xEnd} y1={y(target)} y2={y(target)} />
        <line className="in-chart-cross" x1={x(mid)} x2={x(mid)} y1={top} y2={bottom} />
        <circle className="in-chart-point" cx={x(mid)} cy={y(selected.value)} r="5.5" />
        <circle className="in-chart-point target" cx={x(mid)} cy={y(target)} r="5.5" />
        {months.map((month, i) => {
          if (i !== months.length - 1 && (i % interval !== 0 || i > months.length - 1 - interval))
            return null;
          return (
            <text
              key={month.label}
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 ? "start" : i === months.length - 1 ? "end" : "middle"}
            >
              {month.label}
            </text>
          );
        })}
      </svg>
      <div
        className="in-chart-tip"
        style={{
          left: Math.max(0, Math.min(width - 146, x(mid) - 71)),
          top: Math.max(2, Math.min(y(selected.value), y(target)) - 90),
        }}
        aria-live="polite"
      >
        <b>{selected.label}</b>
        <span>
          <i />
          Won<strong>{money(selected.value)}</strong>
        </span>
        <span>
          <i />
          Target<strong>{money(target)}</strong>
        </span>
      </div>
    </div>
  );
}

export function ProductChart({
  rows,
}: {
  rows: { label: string; color: string; value: number }[];
}) {
  const [hover, setHover] = useState<number | null>(null);
  const sum = rows.reduce((n, row) => n + row.value, 0);
  const ring = 2 * Math.PI * 72;
  const selected = hover == null ? null : rows[hover];
  return (
    <div className="in-product-chart">
      <div className="in-donut" role="img" aria-label={"Won by product, total " + money(sum)}>
        <svg viewBox="0 0 176 176" width="176" height="176">
          {rows.map((row, i) => {
            const prior = rows.slice(0, i).reduce((n, entry) => n + entry.value, 0);
            const arc = sum ? (ring * row.value) / sum : 0;
            return (
              <circle
                key={row.label}
                className="in-donut-segment"
                cx="88"
                cy="88"
                r="72"
                transform="rotate(-90 88 88)"
                fill="none"
                stroke={row.color}
                strokeWidth={hover === i ? 27 : 24}
                strokeDasharray={Math.max(0, arc - 3.2) + " " + (ring - arc + 3.2)}
                strokeDashoffset={sum ? (-prior / sum) * ring : 0}
                opacity={hover == null || hover === i ? 1 : 0.42}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
              />
            );
          })}
        </svg>
        <div aria-live="polite">
          <strong>
            {selected ? Math.round((100 * selected.value) / Math.max(1, sum)) + "%" : compact(sum)}
          </strong>
          <small>{selected?.label ?? "won"}</small>
        </div>
      </div>
      <ul>
        {rows.map((row, i) => (
          <li
            key={row.label}
            tabIndex={0}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            style={{ opacity: hover == null || hover === i ? 1 : 0.4 }}
          >
            <i style={{ background: row.color }} />
            <span>{row.label}</span>
            <b>{compact(row.value)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function QuotaRing({ percent }: { percent: number }) {
  const arc = Math.max(0, Math.min(100, percent));
  return (
    <div className="in-quota-ring">
      <svg viewBox="0 0 132 132" aria-hidden="true">
        <circle cx="66" cy="66" r="60" fill="none" stroke="var(--card-3)" strokeWidth="12" />
        <circle
          className="in-ring-stroke"
          cx="66"
          cy="66"
          r="60"
          pathLength="100"
          fill="none"
          stroke={percent >= 100 ? "var(--good)" : percent >= 50 ? "var(--accent)" : "var(--warn)"}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={arc + " 100"}
          transform="rotate(-90 66 66)"
        />
      </svg>
      <div>
        <b>{percent}%</b>
        <small>of quota</small>
      </div>
    </div>
  );
}
