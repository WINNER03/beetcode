// Growth of the seven common complexity classes, plotted for real on a small input range,
// over shaded zones from excellent to bad. Pure SVG, rendered on the server.

const W = 720, H = 420;
const PAD = { left: 56, right: 104, top: 20, bottom: 48 }; // right margin holds the labels of curves that reach the end
const X_MAX = 20;  // input size n
const Y_MAX = 100; // operations
const PW = W - PAD.left - PAD.right;
const PH = H - PAD.top - PAD.bottom;

const px = (n: number) => PAD.left + (n / X_MAX) * PW;
const py = (y: number) => PAD.top + PH - (Math.min(y, Y_MAX) / Y_MAX) * PH;

const fact = (n: number) => {
  // Gamma-based so the curve is smooth between integers (Stirling's approximation, fine for a chart)
  if (n < 1) return 1;
  return Math.sqrt(2 * Math.PI * n) * Math.pow(n / Math.E, n);
};

const CURVES: { label: string; f: (n: number) => number; color: string }[] = [
  { label: "O(n!)",      f: fact,                                     color: "#fb7185" },
  { label: "O(2ⁿ)",      f: (n) => Math.pow(2, n),                     color: "#fda4af" },
  { label: "O(n²)",      f: (n) => n * n,                              color: "#fecdd3" },
  { label: "O(n log n)", f: (n) => (n <= 1 ? 0 : n * Math.log2(n)),    color: "#fcd34d" },
  { label: "O(n)",       f: (n) => n,                                  color: "#bef264" },
  { label: "O(log n)",   f: (n) => (n <= 1 ? 0 : Math.log2(n)),        color: "#6ee7b7" },
  { label: "O(1)",       f: () => 1,                                   color: "#34d399" },
];

// Points from n = 0 until the curve leaves the top of the plot (that last point lands exactly on the edge)
function path(f: (n: number) => number) {
  const pts: string[] = [];
  let end = X_MAX;
  for (let n = 0; n <= X_MAX + 1e-9; n += 0.05) {
    const y = f(n);
    if (y > Y_MAX) {
      // binary search the crossing between the previous step and this one
      let lo = n - 0.05, hi = n;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (f(mid) > Y_MAX) hi = mid; else lo = mid; }
      pts.push(`${px(lo).toFixed(1)},${py(Y_MAX).toFixed(1)}`);
      end = lo;
      break;
    }
    pts.push(`${px(n).toFixed(1)},${py(y).toFixed(1)}`);
  }
  return { d: `M${pts.join(" L")}`, end, endY: Math.min(f(end), Y_MAX) };
}

// A zone is the area between two boundary functions across the whole x range
function zone(lower: (n: number) => number, upper: (n: number) => number) {
  const top: string[] = [], bottom: string[] = [];
  for (let n = 0; n <= X_MAX + 1e-9; n += 0.1) {
    top.push(`${px(n).toFixed(1)},${py(upper(n)).toFixed(1)}`);
    bottom.unshift(`${px(n).toFixed(1)},${py(lower(n)).toFixed(1)}`);
  }
  return `M${top.join(" L")} L${bottom.join(" L")} Z`;
}

const ZONE_EDGES = {
  excellent: (n: number) => 1.5 + (n <= 1 ? 0 : Math.log2(n)) * 1.4,
  good: (n: number) => n * 1.6,
  fair: (n: number) => n * 5,
};

export type BigOChartLabels = {
  title: string; xAxis: string; yAxis: string;
  excellent: string; good: string; fair: string; bad: string;
};

export default function BigOChart({ labels }: { labels: BigOChartLabels }) {
  const zones = [
    { key: "bad",       d: zone(ZONE_EDGES.fair, () => Y_MAX),        fill: "rgba(225, 29, 72, 0.22)",  swatch: "#e11d48", label: labels.bad },
    { key: "fair",      d: zone(ZONE_EDGES.good, ZONE_EDGES.fair),     fill: "rgba(245, 158, 11, 0.20)", swatch: "#f59e0b", label: labels.fair },
    { key: "good",      d: zone(ZONE_EDGES.excellent, ZONE_EDGES.good), fill: "rgba(163, 230, 53, 0.16)", swatch: "#a3e635", label: labels.good },
    { key: "excellent", d: zone(() => 0, ZONE_EDGES.excellent),        fill: "rgba(16, 185, 129, 0.28)", swatch: "#10b981", label: labels.excellent },
  ];
  const curves = CURVES.map((c) => ({ ...c, ...path(c.f) }));

  // Labels at the right edge sit level with their line, pushed up when they would overlap the one below
  const rightLabelY = new Map<string, number>();
  let floor = Infinity;
  for (const c of [...curves].filter((c) => c.end >= X_MAX - 1e-6).sort((a, b) => a.endY - b.endY)) {
    const y = Math.min(py(c.endY) + 4, floor - 15);
    rightLabelY.set(c.label, y);
    floor = y;
  }

  return (
    <figure className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <figcaption className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="font-semibold text-zinc-100">{labels.title}</span>
        <span className="flex flex-wrap gap-3 text-xs text-zinc-400">
          {[...zones].reverse().map((z) => (
            <span key={z.key} className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm" style={{ background: z.swatch }} />
              {z.label}
            </span>
          ))}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={labels.title}>
        <defs>
          <clipPath id="bigo-plot">
            <rect x={PAD.left} y={PAD.top} width={PW} height={PH} />
          </clipPath>
        </defs>

        <g clipPath="url(#bigo-plot)">
          {zones.map((z) => <path key={z.key} d={z.d} fill={z.fill} />)}
        </g>

        {/* axes */}
        <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={PAD.top + PH} stroke="#52525b" strokeWidth={1.5} />
        <line x1={PAD.left} y1={PAD.top + PH} x2={PAD.left + PW} y2={PAD.top + PH} stroke="#52525b" strokeWidth={1.5} />
        <text x={PAD.left + PW / 2} y={H - 12} textAnchor="middle" fill="#a1a1aa" fontSize={13}>{labels.xAxis}</text>
        <text x={18} y={PAD.top + PH / 2} textAnchor="middle" fill="#a1a1aa" fontSize={13} transform={`rotate(-90 18 ${PAD.top + PH / 2})`}>
          {labels.yAxis}
        </text>

        {/* curves */}
        {curves.map((c) => (
          <path key={c.label} d={c.d} fill="none" stroke={c.color} strokeWidth={2.25} strokeLinecap="round" />
        ))}

        {/* labels: at the top edge for curves that leave the plot, else at the right end */}
        {curves.map((c) => {
          const exitsTop = c.end < X_MAX - 1e-6;
          const x = exitsTop ? px(c.end) + 4 : px(X_MAX) + 8;
          const y = exitsTop ? PAD.top + 14 : rightLabelY.get(c.label)!;
          return (
            <text
              key={c.label} x={x} y={y} textAnchor="start"
              fill={c.color} fontSize={13} fontWeight={600}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {c.label}
            </text>
          );
        })}
      </svg>
    </figure>
  );
}
