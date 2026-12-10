import { useMemo, useState } from "react";
import { formatDate, formatMoney } from "../lib/format";

const WIDTH = 600;
const HEIGHT = 220;
const PAD = { top: 16, right: 12, bottom: 28, left: 12 };

function niceCeiling(value) {
  if (value <= 0) return 100;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
}

export default function BalanceChart({ points }) {
  const [hoverIndex, setHoverIndex] = useState(null);

  const chart = useMemo(() => {
    if (!points || points.length < 2) return null;

    const maxVal = niceCeiling(Math.max(...points.map((p) => p.value)));
    const innerW = WIDTH - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;

    const xy = points.map((p, i) => ({
      ...p,
      x: PAD.left + (i / (points.length - 1)) * innerW,
      y: PAD.top + innerH - (p.value / maxVal) * innerH,
    }));

    const linePath = xy.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L${xy[xy.length - 1].x.toFixed(1)},${PAD.top + innerH} L${xy[0].x.toFixed(1)},${PAD.top + innerH} Z`;

    const gridLines = [0, 0.5, 1].map((t) => PAD.top + innerH * (1 - t));

    return { xy, linePath, areaPath, gridLines, maxVal };
  }, [points]);

  if (!chart) {
    return (
      <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        Not enough history yet to chart a trend.
      </div>
    );
  }

  const { xy, linePath, areaPath, gridLines, maxVal } = chart;
  const active = hoverIndex !== null ? xy[hoverIndex] : xy[xy.length - 1];

  function handleMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const x = ratio * WIDTH;
    let closest = 0;
    let closestDist = Infinity;
    xy.forEach((p, i) => {
      const d = Math.abs(p.x - x);
      if (d < closestDist) {
        closestDist = d;
        closest = i;
      }
    });
    setHoverIndex(closest);
  }

  return (
    <div className="relative rounded-xl border border-border bg-surface p-4">
      <div className="mb-1 flex items-baseline justify-between">
        <p className="text-xs font-medium text-muted-foreground">Outstanding balance over time</p>
        <p className="font-mono text-sm font-semibold text-foreground">{formatMoney(active.value)}</p>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full touch-none"
        role="img"
        aria-label="Line chart of outstanding balance over time"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIndex(null)}
      >
        {gridLines.map((y, i) => (
          <line key={i} x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} stroke="#263249" strokeWidth="1" />
        ))}

        <text x={PAD.left} y={gridLines[0] - 4} className="fill-muted-foreground" fontSize="10">
          {formatMoney(maxVal)}
        </text>
        <text x={PAD.left} y={gridLines[2] - 4} className="fill-muted-foreground" fontSize="10">
          ₹0
        </text>

        <path d={areaPath} fill="#22c55e" fillOpacity="0.1" stroke="none" />
        <path d={linePath} fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {hoverIndex !== null ? (
          <line
            x1={active.x}
            x2={active.x}
            y1={PAD.top}
            y2={HEIGHT - PAD.bottom}
            stroke="#94a3b8"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        ) : null}

        <circle cx={active.x} cy={active.y} r="4" fill="#22c55e" stroke="#0e1223" strokeWidth="2" />

        <text
          x={xy[0].x}
          y={HEIGHT - 8}
          className="fill-muted-foreground"
          fontSize="10"
        >
          {formatDate(xy[0].date)}
        </text>
        <text
          x={xy[xy.length - 1].x}
          y={HEIGHT - 8}
          textAnchor="end"
          className="fill-muted-foreground"
          fontSize="10"
        >
          {formatDate(xy[xy.length - 1].date)}
        </text>
      </svg>

      {hoverIndex !== null ? (
        <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs shadow-lg">
          <p className="font-medium text-foreground">{formatMoney(active.value)}</p>
          <p className="text-muted-foreground">{formatDate(active.date)}</p>
        </div>
      ) : null}
    </div>
  );
}
