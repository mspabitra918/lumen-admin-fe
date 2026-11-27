// "use client";

// import { ArrowDownRight, ArrowUpRight } from "lucide-react";
// import Link from "next/link";
// import { useCallback, useEffect, useState } from "react";
// import { ApplicationsChart, BarList } from "@/components/charts";
// import {
//   Card,
//   CardHeader,
//   cx,
//   ErrorBlock,
//   LoadingBlock,
//   PageHeader,
//   statusLabel,
// } from "@/components/ui";
// import { api, errorMessage } from "@/lib/api";
// import { useAuth } from "@/lib/auth";
// import { humanize, money, num, pctChange } from "@/lib/format";
// import { ANALYTICS_RANGES, type Analytics, type AnalyticsRange, type Stats } from "@/lib/types";

// const RANGE_LABELS: Record<AnalyticsRange, string> = {
//   "1d": "24h",
//   "7d": "7 days",
//   "30d": "30 days",
//   "90d": "90 days",
//   "1y": "1 year",
// };

// function Kpi({
//   label,
//   value,
//   current,
//   previous,
// }: {
//   label: string;
//   value: string;
//   current?: number;
//   previous?: number;
// }) {
//   const change = current !== undefined && previous !== undefined ? pctChange(current, previous) : null;
//   return (
//     <Card className="p-5">
//       <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">{label}</p>
//       <p className="mt-2 text-2xl font-semibold tabular-nums text-ink">{value}</p>
//       {change !== null ? (
//         <p
//           className={cx(
//             "mt-1 flex items-center gap-1 text-xs font-medium",
//             change >= 0 ? "text-emerald-700" : "text-rose-700",
//           )}
//         >
//           {change >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
//           {Math.abs(change).toFixed(1)}% vs previous period
//         </p>
//       ) : (
//         <p className="mt-1 text-xs text-stone-400">No prior-period data</p>
//       )}
//     </Card>
//   );
// }

// export default function DashboardPage() {
//   const { user } = useAuth();
//   const [range, setRange] = useState<AnalyticsRange>("30d");
//   const [analytics, setAnalytics] = useState<Analytics | null>(null);
//   const [stats, setStats] = useState<Stats | null>(null);
//   const [error, setError] = useState<string | null>(null);
//   const [loading, setLoading] = useState(true);

//   const load = useCallback(async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const [a, s] = await Promise.all([
//         api.get<{ analytics: Analytics }>("/analytics", { range }),
//         api.get<{ stats: Stats }>("/stats"),
//       ]);
//       setAnalytics(a.analytics);
//       setStats(s.stats);
//     } catch (err) {
//       setError(errorMessage(err));
//     } finally {
//       setLoading(false);
//     }
//   }, [range]);

//   useEffect(() => {
//     load();
//   }, [load]);

//   const cur = analytics?.current;
//   const prev = analytics?.previous;

//   return (
//     <>
//       <PageHeader
//         title={`Welcome back, ${user?.name.split(" ")[0] ?? ""}`}
//         subtitle="Application volume and funding at a glance."
//         actions={
//           <div className="flex rounded-lg border border-line bg-white p-0.5">
//             {ANALYTICS_RANGES.map((r) => (
//               <button
//                 key={r}
//                 onClick={() => setRange(r)}
//                 className={cx(
//                   "rounded-md px-3 py-1.5 text-xs font-medium transition",
//                   r === range ? "bg-ink text-white" : "text-ink-soft hover:text-ink",
//                 )}
//               >
//                 {RANGE_LABELS[r]}
//               </button>
//             ))}
//           </div>
//         }
//       />

//       {error ? (
//         <Card>
//           <ErrorBlock message={error} onRetry={load} />
//         </Card>
//       ) : loading && !analytics ? (
//         <Card>
//           <LoadingBlock />
//         </Card>
//       ) : (
//         cur &&
//         prev &&
//         analytics && (
//           <div className={cx("space-y-6 transition-opacity", loading && "opacity-60")}>
//             <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
//               <Kpi label="Applications" value={num(cur.total)} current={cur.total} previous={prev.total} />
//               <Kpi label="Requested" value={money(cur.amount)} current={cur.amount} previous={prev.amount} />
//               <Kpi label="Funded" value={num(cur.funded)} current={cur.funded} previous={prev.funded} />
//               <Kpi
//                 label="Funded amount"
//                 value={money(cur.funded_amount)}
//                 current={cur.funded_amount}
//                 previous={prev.funded_amount}
//               />
//             </div>

//             <Card>
//               <CardHeader
//                 title="Applications over time"
//                 subtitle={`Grouped by ${analytics.unit} · Pacific time`}
//               />
//               <div className="p-5">
//                 <ApplicationsChart series={analytics.series} unit={analytics.unit} />
//               </div>
//             </Card>

//             <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
//               <Card>
//                 <CardHeader title="By status" subtitle="Selected range" />
//                 <div className="p-5">
//                   <BarList
//                     rows={analytics.statusBreakdown.map((s) => ({
//                       label: statusLabel(s.status),
//                       value: s.count,
//                     }))}
//                   />
//                 </div>
//               </Card>
//               <Card>
//                 <CardHeader title="Top states" subtitle="Selected range" />
//                 <div className="p-5">
//                   <BarList
//                     rows={analytics.topStates.map((s) => ({
//                       label: s.state || "Unknown",
//                       value: s.count,
//                       sub: money(s.amount),
//                     }))}
//                   />
//                 </div>
//               </Card>
//               <Card>
//                 <CardHeader title="Loan purpose" subtitle="Selected range" />
//                 <div className="p-5">
//                   <BarList
//                     rows={analytics.purposes.map((p) => ({
//                       label: humanize(p.purpose),
//                       value: p.count,
//                       sub: money(p.amount),
//                     }))}
//                   />
//                 </div>
//               </Card>
//             </div>

//             {stats && (
//               <Card>
//                 <CardHeader
//                   title="All time"
//                   action={
//                     <Link href="/applications?all=1" className="text-xs font-medium text-moss hover:underline">
//                       View all applications →
//                     </Link>
//                   }
//                 />
//                 <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
//                   <div>
//                     <p className="text-xs text-ink-soft">Applications</p>
//                     <p className="text-lg font-semibold tabular-nums">{num(stats.total)}</p>
//                   </div>
//                   <div>
//                     <p className="text-xs text-ink-soft">Funded</p>
//                     <p className="text-lg font-semibold tabular-nums">{num(stats.funded)}</p>
//                   </div>
//                   <div>
//                     <p className="text-xs text-ink-soft">Total requested</p>
//                     <p className="text-lg font-semibold tabular-nums">{money(stats.totalLoanAmount)}</p>
//                   </div>
//                   <div>
//                     <p className="text-xs text-ink-soft">Average request</p>
//                     <p className="text-lg font-semibold tabular-nums">{money(stats.averageLoanAmount)}</p>
//                   </div>
//                 </div>
//               </Card>
//             )}
//           </div>
//         )
//       )}
//     </>
//   );
// }

import { redirect } from "next/navigation";

export default function DashboardPage() {
  redirect("/applications");
}
