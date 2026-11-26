"use client";

import { ArrowDown, ArrowUp, Download, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  cx,
  EmptyBlock,
  ErrorBlock,
  inputClass,
  LoadingBlock,
  PageHeader,
  Pagination,
  statusLabel,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateTime, humanize, money } from "@/lib/format";
import { APPLICATION_STATUSES, type ApplicationListItem, type Paginated } from "@/lib/types";

type ListResponse = Paginated & { applications: ApplicationListItem[] };

const SORTABLE: { key: string; label: string }[] = [
  { key: "first_name", label: "Applicant" },
  { key: "loan_amount", label: "Amount" },
  { key: "status", label: "Status" },
  { key: "created_at", label: "Submitted" },
];

function ApplicationsView() {
  const { can } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const status = params.get("status") ?? "";
  const search = params.get("search") ?? "";
  const dateFrom = params.get("dateFrom") ?? "";
  const dateTo = params.get("dateTo") ?? "";
  const all = params.get("all") === "1";
  const page = Number(params.get("page") ?? "1") || 1;
  const sortBy = params.get("sortBy") ?? "created_at";
  const sortOrder = (params.get("sortOrder") ?? "desc") as "asc" | "desc";

  const [searchInput, setSearchInput] = useState(search);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => setSearchInput(search), [search]);

  const setParams = useCallback(
    (patch: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "") next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.delete("page");
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await api.get<ListResponse>("/applications", {
        status,
        search,
        dateFrom,
        dateTo,
        all: all ? "1" : undefined,
        page,
        limit: 25,
        sortBy,
        sortOrder,
      });
      setData(r);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [status, search, dateFrom, dateTo, all, page, sortBy, sortOrder]);

  useEffect(() => {
    load();
  }, [load]);

  // Debounce search typing into the URL.
  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(() => setParams({ search: searchInput.trim() }), 350);
    return () => clearTimeout(t);
  }, [searchInput, search, setParams]);

  function toggleSort(key: string) {
    if (sortBy === key) setParams({ sortOrder: sortOrder === "asc" ? "desc" : "asc" }, false);
    else setParams({ sortBy: key, sortOrder: "desc" }, false);
  }

  async function exportCsv() {
    setExporting(true);
    setExportError(null);
    try {
      await api.download("/export-applications", "applications.csv");
    } catch (err) {
      setExportError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  const scopeLabel = search
    ? "Matching search across all dates"
    : dateFrom || dateTo
      ? `From ${dateFrom || "the start"} to ${dateTo || "today"}`
      : all
        ? "All dates"
        : "Today only (Pacific time)";

  return (
    <>
      <PageHeader
        title="Applications"
        subtitle={scopeLabel}
        actions={
          can("admin", "reviewer") && (
            <Button variant="secondary" onClick={exportCsv} loading={exporting}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          )
        }
      />
      {exportError && <p className="-mt-4 mb-4 text-sm text-coral-dark">{exportError}</p>}

      <Card className="mb-4 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1.3fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              className={cx(inputClass, "pl-9")}
              placeholder="Search name, email, phone, application ID…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <select
            className={inputClass}
            value={status}
            onChange={(e) => setParams({ status: e.target.value })}
          >
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
          <input
            type="date"
            className={inputClass}
            value={dateFrom}
            onChange={(e) => setParams({ dateFrom: e.target.value })}
            aria-label="From date"
          />
          <input
            type="date"
            className={inputClass}
            value={dateTo}
            onChange={(e) => setParams({ dateTo: e.target.value })}
            aria-label="To date"
          />
          <div className="flex gap-2">
            <Button
              variant={all && !dateFrom && !dateTo ? "primary" : "secondary"}
              onClick={() => setParams({ all: all ? null : "1", dateFrom: null, dateTo: null })}
            >
              {all ? "Today" : "All dates"}
            </Button>
            {(status || search || dateFrom || dateTo || all) && (
              <Button variant="ghost" onClick={() => router.replace(pathname)}>
                Reset
              </Button>
            )}
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorBlock message={error} onRetry={load} />
        ) : loading && !data ? (
          <LoadingBlock />
        ) : !data?.applications.length ? (
          <EmptyBlock>
            No applications found.
            {!all && !dateFrom && !dateTo && !search && (
              <>
                {" "}
                <button className="font-medium text-moss underline" onClick={() => setParams({ all: "1" })}>
                  Show all dates
                </button>
              </>
            )}
          </EmptyBlock>
        ) : (
          <>
            <div className={cx("overflow-x-auto transition-opacity", loading && "opacity-60")}>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream/60 text-xs uppercase tracking-wide text-ink-soft">
                  <tr>
                    <th className="px-4 py-3 font-medium">ID</th>
                    {SORTABLE.map((c) => (
                      <th key={c.key} className="px-4 py-3 font-medium">
                        <button
                          className="inline-flex items-center gap-1 uppercase hover:text-ink"
                          onClick={() => toggleSort(c.key)}
                        >
                          {c.label}
                          {sortBy === c.key &&
                            (sortOrder === "asc" ? (
                              <ArrowUp className="h-3 w-3" />
                            ) : (
                              <ArrowDown className="h-3 w-3" />
                            ))}
                        </button>
                      </th>
                    ))}
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium">Purpose</th>
                    <th className="px-4 py-3 font-medium">Bank</th>
                    <th className="px-4 py-3 font-medium">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.applications.map((a) => (
                    <tr
                      key={a.application_id}
                      className="cursor-pointer hover:bg-cream/50"
                      onClick={() => router.push(`/applications/${a.application_id}`)}
                    >
                      <td className="px-4 py-3 font-mono text-xs">
                        <Link
                          href={`/applications/${a.application_id}`}
                          className="text-moss hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {a.application_id}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink">
                          {a.first_name} {a.last_name}
                        </div>
                        <div className="text-xs text-ink-soft">{a.email}</div>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {money(a.loan_amount)}
                        <div className="text-xs text-ink-soft">{a.loan_term} mo</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge value={a.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{dateTime(a.created_at)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {[a.city, a.state].filter(Boolean).join(", ") || "—"}
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{humanize(a.loan_purpose)}</td>
                      <td className="px-4 py-3 text-ink-soft">
                        {a.bank_name || "—"}
                        {a.bank_verification_completed && (
                          <div className="text-xs text-emerald-700">Verified</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-soft">{a.utm_source || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onPage={(p) => setParams({ page: String(p) }, false)}
            />
          </>
        )}
      </Card>
    </>
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <ApplicationsView />
    </Suspense>
  );
}
