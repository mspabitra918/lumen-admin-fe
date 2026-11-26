"use client";

import { Search, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmModal,
  cx,
  EmptyBlock,
  ErrorBlock,
  Field,
  inputClass,
  LoadingBlock,
  Modal,
  PageHeader,
  Pagination,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateTime, humanize } from "@/lib/format";
import { ROLES, type AdminUser, type Paginated, type Role } from "@/lib/types";

type ListResponse = Paginated & { users: AdminUser[] };

export default function UsersPage() {
  const { user: me, can, loading: authLoading } = useAuth();
  const router = useRouter();

  const [page, setPage] = useState(1);
  const [role, setRole] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const [toggleTarget, setToggleTarget] = useState<AdminUser | null>(null);
  const [toggling, setToggling] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const isAdmin = can("admin");

  useEffect(() => {
    if (!authLoading && !isAdmin) router.replace("/");
  }, [authLoading, isAdmin, router]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<ListResponse>("/users", { page, limit: 20, search, role }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, page, search, role]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive() {
    if (!toggleTarget) return;
    setToggling(true);
    const action = toggleTarget.is_active ? "deactivate" : "activate";
    try {
      await api.put(`/users/${toggleTarget.id}/${action}`);
      setNotice({ tone: "success", text: `${toggleTarget.name} ${action}d.` });
      setToggleTarget(null);
      await load();
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  }

  if (!isAdmin) return null;

  return (
    <>
      <PageHeader
        title="Team"
        subtitle="Admin portal accounts and their roles."
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" /> Add user
          </Button>
        }
      />

      {notice && (
        <div className="mb-4">
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      )}

      <Card className="mb-4 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              className={cx(inputClass, "pl-9")}
              placeholder="Search name or email…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <select
            className={inputClass}
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All roles</option>
            {(["admin", "reviewer", "viewer", "closer", "verification_agent"] as Role[]).map((r) => (
              <option key={r} value={r}>
                {humanize(r)}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorBlock message={error} onRetry={load} />
        ) : loading && !data ? (
          <LoadingBlock />
        ) : !data?.users.length ? (
          <EmptyBlock>No users found.</EmptyBlock>
        ) : (
          <>
            <div className={cx("overflow-x-auto", loading && "opacity-60")}>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream/60 text-xs uppercase tracking-wide text-ink-soft">
                  <tr>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Last login</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium">
                          {u.name}
                          {u.id === me?.id && <span className="ml-2 text-xs text-ink-soft">(you)</span>}
                        </div>
                        <div className="text-xs text-ink-soft">{u.email}</div>
                      </td>
                      <td className="px-4 py-3">{humanize(u.role)}</td>
                      <td className="px-4 py-3">
                        <Badge value={u.is_active ? "active" : "inactive"} label={u.is_active ? "Active" : "Inactive"} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{dateTime(u.last_login)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{dateTime(u.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        {u.id !== me?.id && (
                          <Button
                            variant={u.is_active ? "ghost" : "secondary"}
                            className={u.is_active ? "text-coral-dark" : undefined}
                            onClick={() => setToggleTarget(u)}
                          >
                            {u.is_active ? "Deactivate" : "Activate"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>

      <ConfirmModal
        open={!!toggleTarget}
        title={toggleTarget?.is_active ? "Deactivate user?" : "Activate user?"}
        message={
          toggleTarget?.is_active
            ? `${toggleTarget?.name} will be signed out and won't be able to sign in until reactivated.`
            : `${toggleTarget?.name} will be able to sign in again.`
        }
        confirmLabel={toggleTarget?.is_active ? "Deactivate" : "Activate"}
        danger={toggleTarget?.is_active}
        loading={toggling}
        onConfirm={toggleActive}
        onClose={() => setToggleTarget(null)}
      />

      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onCreated={(u) => {
          setInviteOpen(false);
          setNotice({ tone: "success", text: `${u.name} (${u.email}) can now sign in.` });
          load();
        }}
      />
    </>
  );
}

function InviteModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (u: AdminUser) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("reviewer");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName("");
      setEmail("");
      setPassword("");
      setRole("reviewer");
      setError(null);
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const r = await api.post<{ user: AdminUser }>("/auth/register", {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      onCreated(r.user);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title="Add user" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Name">
          <input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email">
          <input required type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Temporary password" hint="At least 8 characters. Share it securely.">
          <input
            required
            type="text"
            autoComplete="new-password"
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Role">
          <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {humanize(r)}
              </option>
            ))}
          </select>
        </Field>
        <p className="text-xs text-ink-soft">
          Admin: everything. Reviewer: edit applications, change status, export. Viewer: read-only.
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Create user
          </Button>
        </div>
      </form>
    </Modal>
  );
}
