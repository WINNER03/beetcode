type Box = { x: number; y: number; w: number; label: string; sub?: string; core?: boolean; stack?: boolean };

const H = 56;

const BOXES: Box[] = [
  { x: 20, y: 60, w: 120, label: "Alice", sub: "phone app" },
  { x: 20, y: 300, w: 120, label: "Bob", sub: "phone app" },
  { x: 190, y: 180, w: 120, label: "Load balancer" },
  { x: 360, y: 180, w: 140, label: "Chat gateways", sub: "WebSocket", core: true, stack: true },
  { x: 360, y: 60, w: 140, label: "Presence", sub: "heartbeats" },
  { x: 560, y: 60, w: 170, label: "Session registry", sub: "Redis: user → gateway" },
  { x: 560, y: 180, w: 170, label: "Message service", sub: "order + route", core: true },
  { x: 790, y: 20, w: 190, label: "Message store", sub: "Cassandra, by chat id" },
  { x: 790, y: 100, w: 190, label: "Inbox queue", sub: "undelivered, per user" },
  { x: 790, y: 180, w: 190, label: "Group service", sub: "members + fan-out" },
  { x: 790, y: 260, w: 190, label: "Push service", sub: "Apple / Google push" },
  { x: 20, y: 430, w: 120, label: "CDN", sub: "edge cache" },
  { x: 190, y: 430, w: 140, label: "Media service", sub: "upload" },
  { x: 380, y: 430, w: 150, label: "Object storage", sub: "encrypted blobs" },
];

// [path, both ends?, dashed?]
const LINKS: [string, boolean, boolean][] = [
  ["M140 88 L190 200", true, false],
  ["M140 328 L190 216", true, false],
  ["M310 208 L360 208", true, false],
  ["M500 208 L560 208", true, false],
  ["M430 180 L430 116", false, false],
  ["M645 180 L645 116", false, false],
  ["M730 200 L790 48", false, false],
  ["M730 204 L790 128", false, false],
  ["M730 208 L790 208", false, false],
  ["M730 214 L790 288", false, false],
  // media path
  ["M140 100 L165 100 L165 458 L190 458", false, true],
  ["M330 458 L380 458", false, true],
  ["M455 486 L455 530 L80 530 L80 486", false, true],
  ["M80 430 L80 356", false, true],
];

export default function ChatArchitecture({ labels }: { labels: { title: string; messages: string; media: string } }) {
  return (
    <figure className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <figcaption className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="font-semibold text-zinc-200">{labels.title}</span>
        <span className="flex gap-4 text-zinc-400">
          <span className="flex items-center gap-2"><span className="h-0.5 w-6 bg-rose-500" />{labels.messages}</span>
          <span className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-zinc-400" />{labels.media}</span>
        </span>
      </figcaption>
      <div className="mt-3 overflow-x-auto">
        <svg viewBox="0 0 1000 550" className="min-w-[720px]" role="img" aria-label={labels.title}>
          <defs>
            <marker id="sd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill="#f43f5e" />
            </marker>
            <marker id="sd-arrow-dim" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill="#a1a1aa" />
            </marker>
          </defs>

          {LINKS.map(([d, both, dashed]) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke={dashed ? "#a1a1aa" : "#f43f5e"}
              strokeWidth={2}
              strokeDasharray={dashed ? "6 5" : undefined}
              markerEnd={`url(#${dashed ? "sd-arrow-dim" : "sd-arrow"})`}
              markerStart={both ? "url(#sd-arrow)" : undefined}
            />
          ))}

          {BOXES.map((b) => (
            <g key={b.label}>
              {b.stack && <rect x={b.x + 6} y={b.y - 6} width={b.w} height={H} rx={10} fill="#18181b" stroke="#3f3f46" />}
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={H}
                rx={10}
                fill={b.core ? "#2a0f17" : "#18181b"}
                stroke={b.core ? "#f43f5e" : "#3f3f46"}
                strokeWidth={b.core ? 2 : 1.5}
              />
              <text x={b.x + b.w / 2} y={b.sub ? b.y + 24 : b.y + 33} textAnchor="middle" fontSize="14" fontWeight="600" fill="#f4f4f5">
                {b.label}
              </text>
              {b.sub && (
                <text x={b.x + b.w / 2} y={b.y + 42} textAnchor="middle" fontSize="11" fill="#a1a1aa">
                  {b.sub}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </figure>
  );
}
