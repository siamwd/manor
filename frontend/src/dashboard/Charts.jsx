import { useEffect, useRef, useState } from "react";
import { cls } from "../lib/format";

// Chart tokens (single-series charts → one hue, no legend; text uses text tokens).
const VIZ = {
  series: "#257de0",
  grid: "#eef0f3",
  axis: "#e2e5ea",
  textPrimary: "#191919",
  textSecondary: "#666666",
  surface: "#ffffff",
};

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    setW(ref.current.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

/**
 * Area/line chart over time with crosshair + tooltip.
 * data: [{ date, value }]
 */
export function TimeSeriesChart({ data, height = 260, format = (v) => v, label = "Value", minMax = 4 }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { top: 16, right: 16, bottom: 28, left: 56 };
  const w = Math.max(0, width - pad.left - pad.right);
  const h = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(...data.map((d) => d.value), minMax));
  const x = (i) => (data.length <= 1 ? w / 2 : (i / (data.length - 1)) * w);
  const y = (v) => h - (v / max) * h;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);

  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join("");
  const area = data.length ? `${line}L${x(data.length - 1)},${h}L${x(0)},${h}Z` : "";

  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(w / 80))));
  const fmtDate = (s, long) => new Date(s).toLocaleDateString("en-GB", long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left - pad.left;
    const i = Math.round((px / w) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  }

  const hp = hover != null ? data[hover] : null;

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={`${label} over time`} onMouseMove={onMove} onMouseLeave={() => setHover(null)} className="block">
          <g transform={`translate(${pad.left},${pad.top})`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={0} x2={w} y1={y(t)} y2={y(t)} stroke={t === 0 ? VIZ.axis : VIZ.grid} strokeWidth={1} />
                <text x={-10} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={VIZ.textSecondary}>
                  {format(t, true)}
                </text>
              </g>
            ))}
            {data.map((d, i) =>
              i % labelEvery === 0 || i === data.length - 1 ? (
                <text key={d.date} x={x(i)} y={h + 18} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize={11} fill={VIZ.textSecondary}>
                  {fmtDate(d.date)}
                </text>
              ) : null,
            )}
            <path d={area} fill={VIZ.series} fillOpacity={0.1} />
            <path d={line} fill="none" stroke={VIZ.series} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {data.length > 0 && hover == null && (
              <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].value)} r={4} fill={VIZ.series} stroke={VIZ.surface} strokeWidth={2} />
            )}
            {hp && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={0} y2={h} stroke={VIZ.textSecondary} strokeWidth={1} />
                <circle cx={x(hover)} cy={y(hp.value)} r={5} fill={VIZ.series} stroke={VIZ.surface} strokeWidth={2} />
              </g>
            )}
            <rect x={0} y={0} width={w} height={h} fill="transparent" />
          </g>
        </svg>
      )}
      {hp && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
          style={{
            left: Math.min(Math.max(pad.left + x(hover) - 70, 0), width - 150),
            top: Math.max(0, pad.top + y(hp.value) - 64),
            width: 140,
          }}
        >
          <p style={{ color: VIZ.textSecondary }}>{fmtDate(hp.date, true)}</p>
          <p className="mt-0.5 flex items-center gap-1.5 font-semibold" style={{ color: VIZ.textPrimary }}>
            <span className="h-2 w-2 rounded-full" style={{ background: VIZ.series }} />
            {format(hp.value)}
          </p>
          {hp.extra && <p style={{ color: VIZ.textSecondary }}>{hp.extra}</p>}
        </div>
      )}
    </div>
  );
}

/** Horizontal bars, single hue, value at the tip, hover tooltip. rows: [{ label, value, hint }] */
export function BarList({ rows, format = (v) => v, total }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(...rows.map((r) => r.value), 1);
  const sum = total ?? rows.reduce((s, r) => s + r.value, 0);
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label} className="relative grid grid-cols-[96px_1fr] items-center gap-3 text-sm" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          <span className="truncate" style={{ color: VIZ.textPrimary }}>
            {r.label}
          </span>
          <div className="flex items-center gap-2">
            <div className="h-5 flex-1">
              <div
                className={cls("h-full rounded-r transition-opacity", hover != null && hover !== i && "opacity-50")}
                style={{ width: `${Math.max(r.value ? 2 : 0, (r.value / max) * 100)}%`, background: VIZ.series, maxWidth: "calc(100% - 40px)" }}
              />
            </div>
            <span className="w-10 shrink-0 text-right tabular-nums" style={{ color: VIZ.textPrimary }}>
              {format(r.value)}
            </span>
          </div>
          {hover === i && (
            <div className="pointer-events-none absolute -top-9 left-24 z-10 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg">
              <span className="font-semibold">{r.label}</span>: {format(r.value)} · {sum ? Math.round((r.value / sum) * 100) : 0}%
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
