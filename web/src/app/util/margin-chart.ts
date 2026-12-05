/** Small SVG line chart model: scales, ticks, paths and dots, built without a charting library. */
export interface ChartPoint {
  /** Milliseconds since the epoch. */
  x: number;
  y: number;
}

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  points: ChartPoint[];
}

export interface ChartDot {
  x: number;
  y: number;
  color: string;
  title: string;
}

export interface ChartBand {
  /** Value range the band covers on the y axis. */
  from: number;
  to: number;
  color: string;
}

export interface ChartOptions {
  width: number;
  height: number;
  yMin?: number;
  yMax?: number;
  formatY: (n: number) => string;
  bands?: ChartBand[];
}

export interface ChartModel {
  width: number;
  height: number;
  plot: { left: number; right: number; top: number; bottom: number };
  yTicks: { y: number; label: string }[];
  xTicks: { x: number; label: string }[];
  lines: { key: string; label: string; color: string; d: string; last: { x: number; y: number } | null }[];
  dots: { cx: number; cy: number; color: string; title: string }[];
  bands: { y: number; height: number; color: string }[];
}

const PAD = { left: 58, right: 14, top: 12, bottom: 26 };

function niceStep(range: number, target: number): number {
  const raw = range / Math.max(1, target);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

export function buildChart(series: ChartSeries[], dots: ChartDot[], opts: ChartOptions): ChartModel | null {
  const all = [...series.flatMap((s) => s.points), ...dots];
  if (!all.length) {
    return null;
  }
  const left = PAD.left;
  const right = opts.width - PAD.right;
  const top = PAD.top;
  const bottom = opts.height - PAD.bottom;

  let xMin = Math.min(...all.map((p) => p.x));
  let xMax = Math.max(...all.map((p) => p.x));
  if (xMin === xMax) {
    xMin -= 43_200_000;
    xMax += 43_200_000;
  }
  const dataMin = Math.min(...all.map((p) => p.y));
  const dataMax = Math.max(...all.map((p) => p.y));
  let yMin = opts.yMin ?? Math.min(0, dataMin);
  let yMax = opts.yMax ?? dataMax;
  if (yMax <= yMin) {
    yMax = yMin + 1;
  }
  const step = niceStep(yMax - yMin, 4);
  yMax = opts.yMax ?? Math.ceil(yMax / step) * step;
  yMin = opts.yMin ?? Math.floor(yMin / step) * step;

  const sx = (x: number) => left + ((x - xMin) / (xMax - xMin)) * (right - left);
  const sy = (y: number) => bottom - ((y - yMin) / (yMax - yMin)) * (bottom - top);

  const yTicks: { y: number; label: string }[] = [];
  for (let v = yMin; v <= yMax + step / 2; v += step) {
    yTicks.push({ y: sy(v), label: opts.formatY(v) });
  }
  const xTicks: { x: number; label: string }[] = [];
  const count = 5;
  for (let i = 0; i < count; i++) {
    const t = xMin + ((xMax - xMin) * i) / (count - 1);
    xTicks.push({
      x: sx(t),
      label: new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    });
  }

  const lines = series.map((s) => {
    const pts = [...s.points].sort((a, b) => a.x - b.x);
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
    const last = pts.length ? { x: sx(pts[pts.length - 1].x), y: sy(pts[pts.length - 1].y) } : null;
    return { key: s.key, label: s.label, color: s.color, d, last };
  });

  const bands = (opts.bands ?? []).map((b) => {
    const y1 = sy(Math.min(b.to, yMax));
    const y2 = sy(Math.max(b.from, yMin));
    return { y: y1, height: Math.max(0, y2 - y1), color: b.color };
  });

  return {
    width: opts.width,
    height: opts.height,
    plot: { left, right, top, bottom },
    yTicks,
    xTicks,
    lines,
    dots: dots.map((d) => ({ cx: sx(d.x), cy: sy(d.y), color: d.color, title: d.title })),
    bands,
  };
}
