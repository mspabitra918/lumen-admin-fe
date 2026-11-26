"use client";

import { useState } from "react";
import type { AnalyticsPoint } from "@/lib/types";
import { money } from "@/lib/format";

function bucketLabel(bucket: string, unit: "hour" | "day" | "month") {
  // Buckets are Pacific local time "YYYY-MM-DDTHH:MM:SS" — parse as-is, no TZ shift.
  const [date, time = "00:00"] = bucket.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (unit === "hour") {
    const h = Number(time.slice(0, 2));
    return `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
  }
  if (unit === "month") return `${months[m - 1]} ${String(y).slice(2)}`;
  return `${months[m - 1]} ${d}`;
}

/** Stacked bars: funded on the bottom, everything else above. */
export function ApplicationsChart({
  series,
  unit,
}: {
  series: AnalyticsPoint[];
  unit: "hour" | "day" | "month";
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...series.map((p) => p.total));
  const H = 180;
  const labelEvery = Math.max(1, Math.ceil(series.length / 8));
  const active = hover !== null ? series[hover] : null;

  if (!series.length) {
    return <div className="py-16 text-center text-sm text-ink-soft">No data in this range.</div>;
  }

  return (
    <div>
      <div className="mb-3 flex h-10 items-start justify-between gap-4 text-xs text-ink-soft">
        <div className="flex gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-moss" /> Funded
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sage/50" /> Other
          </span>
        </div>
        {active && (
          <div className="text-right">
            <div className="font-medium text-ink">{bucketLabel(active.bucket, unit)}</div>
            <div>
              {active.total} apps · {active.funded} funded · {money(active.amount)}
            </div>
          </div>
        )}
      </div>
      <div className="flex h-[180px] items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
        {series.map((p, i) => {
          const total = (p.total / max) * H;
          const funded = (p.funded / max) * H;
          return (
            <div
              key={p.bucket}
              className="flex h-full flex-1 cursor-default flex-col justify-end"
              onMouseEnter={() => setHover(i)}
            >
              <div
                className={hover === i ? "rounded-t-sm bg-sage/80" : "rounded-t-sm bg-sage/50"}
                style={{ height: Math.max(0, total - funded) }}
              />
              <div className="bg-moss" style={{ height: funded }} />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-[2px] text-[10px] text-ink-soft">
        {series.map((p, i) => (
          <div key={p.bucket} className="flex-1 overflow-visible whitespace-nowrap">
            {i % labelEvery === 0 ? bucketLabel(p.bucket, unit) : ""}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BarList({
  rows,
  format = (n: number) => n.toLocaleString(),
}: {
  rows: { label: string; value: number; sub?: string }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <div className="py-8 text-center text-sm text-ink-soft">No data.</div>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex justify-between gap-2 text-sm">
            <span className="truncate text-ink">{r.label}</span>
            <span className="shrink-0 tabular-nums text-ink-soft">
              {format(r.value)}
              {r.sub && <span className="ml-2 text-stone-400">{r.sub}</span>}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-cream">
            <div className="h-1.5 rounded-full bg-moss" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
