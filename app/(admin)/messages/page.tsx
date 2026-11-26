"use client";

import { Mail, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Card,
  cx,
  EmptyBlock,
  ErrorBlock,
  inputClass,
  LoadingBlock,
  PageHeader,
  Pagination,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { ContactMessage, Paginated } from "@/lib/types";

type ListResponse = Paginated & { messages: ContactMessage[] };

export default function MessagesPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<ListResponse>("/messages", { page, limit: 20, search }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader title="Messages" subtitle="Submissions from the website contact form." />

      <Card className="mb-4 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            className={cx(inputClass, "pl-9")}
            placeholder="Search name, email, subject…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorBlock message={error} onRetry={load} />
        ) : loading && !data ? (
          <LoadingBlock />
        ) : !data?.messages.length ? (
          <EmptyBlock>No messages.</EmptyBlock>
        ) : (
          <>
            <ul className={cx("divide-y divide-line", loading && "opacity-60")}>
              {data.messages.map((m) => {
                const open = openId === m.id;
                return (
                  <li key={m.id}>
                    <button
                      className="flex w-full items-start gap-4 px-5 py-4 text-left hover:bg-cream/50"
                      onClick={() => setOpenId(open ? null : m.id)}
                      aria-expanded={open}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-moss">
                        <Mail className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                          <span className="font-medium text-ink">
                            {m.name} <span className="font-normal text-ink-soft">&lt;{m.email}&gt;</span>
                          </span>
                          <span className="text-xs text-ink-soft">{m.created_at ?? "—"}</span>
                        </span>
                        <span className="block text-sm font-medium text-ink">{m.subject}</span>
                        <span className={cx("block text-sm text-ink-soft", !open && "line-clamp-1")}>
                          {m.message}
                        </span>
                      </span>
                    </button>
                    {open && (
                      <div className="flex flex-wrap gap-x-6 gap-y-1 px-5 pb-4 pl-17 text-xs text-ink-soft">
                        <span>IP {m.ip_address}</span>
                        {m.replied_at && <span>Replied {m.replied_at}</span>}
                        <a
                          className="font-medium text-moss hover:underline"
                          href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                        >
                          Reply by email
                        </a>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
