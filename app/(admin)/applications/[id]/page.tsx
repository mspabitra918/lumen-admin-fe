"use client";

import {
  ArrowLeft,
  Eye,
  EyeOff,
  FileDown,
  Pencil,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmModal,
  ErrorBlock,
  Field,
  inputClass,
  LoadingBlock,
  PageHeader,
  statusLabel,
} from "@/components/ui";
import { api, buildUrl, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { FIELD_GROUPS, mask, toDateInput, type FieldDef } from "@/lib/fields";
import { dateOnly, dateTime, humanize, money } from "@/lib/format";
import {
  APPLICATION_STATUSES,
  VERIFICATION_STATUSES,
  type ApplicationDetail,
  type AuditEntry,
  type BankVerificationInfo,
} from "@/lib/types";

interface DetailResponse {
  application: ApplicationDetail;
  bankVerification: BankVerificationInfo | null;
  auditLog: AuditEntry[];
}

interface Revealed {
  ssn: string | null;
  driverLicense: string | null;
  accountNumber: string | null;
}

function displayValue(
  field: FieldDef,
  value: unknown,
  revealed: Revealed | null,
  showSecret: boolean,
) {
  if (field.sensitive) {
    if (revealed) return revealed[field.sensitive] || "—";
    return mask(value);
  }
  if (field.secret && !showSecret) return mask(value);
  if (value === null || value === undefined || value === "") return "—";
  switch (field.type) {
    case "money":
      return money(value, 2);
    case "date":
      return dateOnly(value);
    case "datetime":
      return dateTime(value);
    case "bool":
      return value ? "Yes" : "No";
    case "select":
      return humanize(value);
    case "url":
      return (
        <a
          href={String(value)}
          target="_blank"
          rel="noreferrer"
          className="break-all text-moss hover:underline"
        >
          {String(value)}
        </a>
      );
    default:
      return String(value);
  }
}

function initialFormValue(field: FieldDef, value: unknown): string {
  if (field.sensitive || field.secret) return ""; // blank = keep current
  if (value === null || value === undefined) return "";
  if (field.type === "date") return toDateInput(value);
  return String(value);
}

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useAuth();
  const canEdit = can("admin", "reviewer");
  const isAdmin = can("admin");

  const [data, setData] = useState<DetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [showSecrets, setShowSecrets] = useState(false);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [newStatus, setNewStatus] = useState("");
  const [confirmStatus, setConfirmStatus] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

  const [bvEditing, setBvEditing] = useState(false);
  const [bvForm, setBvForm] = useState<Record<string, string>>({});
  const [bvSaving, setBvSaving] = useState(false);
  const [showBvPassword, setShowBvPassword] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await api.get<DetailResponse>(
        `/applications/${encodeURIComponent(id)}`,
      );
      setData(r);
      setNewStatus(r.application.status);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const app = data?.application;
  const bv = data?.bankVerification;

  function startEdit() {
    if (!app) return;
    const f: Record<string, string> = {};
    for (const g of FIELD_GROUPS)
      for (const field of g.fields)
        if (field.patch)
          f[field.patch] = initialFormValue(field, app[field.key]);
    setForm(f);
    setEditing(true);
    setNotice(null);
  }

  async function saveEdit() {
    if (!app) return;
    const body: Record<string, string> = {};
    for (const g of FIELD_GROUPS)
      for (const field of g.fields) {
        if (!field.patch) continue;
        const v = form[field.patch]?.trim() ?? "";
        if (v === "") continue; // backend ignores blanks; can't clear a field
        if (v !== initialFormValue(field, app[field.key]))
          body[field.patch] = v;
      }
    if (!Object.keys(body).length) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/applications/${encodeURIComponent(id)}`, body);
      setEditing(false);
      setRevealed(null);
      setNotice({ tone: "success", text: "Application updated." });
      await load();
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function saveStatus() {
    setStatusSaving(true);
    try {
      await api.patch(`/applications/${encodeURIComponent(id)}`, {
        status: newStatus,
      });
      setConfirmStatus(false);
      setNotice({
        tone: "success",
        text: `Status set to ${statusLabel(newStatus)}. The applicant has been emailed.`,
      });
      await load();
    } catch (err) {
      setConfirmStatus(false);
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setStatusSaving(false);
    }
  }

  async function reveal() {
    setRevealing(true);
    try {
      const r = await api.post<Revealed>(
        `/applications/${encodeURIComponent(id)}/reveal-sensitive`,
      );
      setRevealed({
        ssn: r.ssn,
        driverLicense: r.driverLicense,
        accountNumber: r.accountNumber,
      });
      load(); // refresh audit log (reveal is recorded)
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setRevealing(false);
    }
  }

  function startBvEdit() {
    if (!bv) return;
    setBvForm({
      full_name: bv.full_name ?? "",
      email: bv.email ?? "",
      bank_name: bv.bank_name ?? "",
      account_type: (bv.account_type ?? "").toLowerCase(),
      online_banking_username: "",
      online_banking_password: "",
      verification_status: bv.verification_status ?? "pending",
    });
    setBvEditing(true);
    setNotice(null);
  }

  async function saveBv() {
    if (!bv) return;
    const body: Record<string, string> = {};
    const original: Record<string, string> = {
      full_name: bv.full_name ?? "",
      email: bv.email ?? "",
      bank_name: bv.bank_name ?? "",
      account_type: (bv.account_type ?? "").toLowerCase(),
      verification_status: bv.verification_status ?? "",
    };
    for (const [k, v] of Object.entries(bvForm)) {
      const t = v.trim();
      if (k === "online_banking_username" || k === "online_banking_password") {
        if (t) body[k] = t;
      } else if (t && t !== original[k]) body[k] = t;
    }
    if (!Object.keys(body).length) {
      setBvEditing(false);
      return;
    }
    setBvSaving(true);
    try {
      await api.patch(`/applications/${encodeURIComponent(id)}`, {
        bankVerification: body,
      });
      setBvEditing(false);
      setNotice({ tone: "success", text: "Bank verification updated." });
      await load();
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setBvSaving(false);
    }
  }

  async function doDelete() {
    setDeleting(true);
    try {
      await api.delete(`/applications/${encodeURIComponent(id)}`);
      router.replace("/applications?all=1");
    } catch (err) {
      setConfirmDelete(false);
      setNotice({ tone: "error", text: errorMessage(err) });
      setDeleting(false);
    }
  }

  if (loading && !data) return <LoadingBlock />;
  if (error || !app)
    return (
      <>
        <BackLink />
        <Card>
          <ErrorBlock
            message={error ?? "Application not found"}
            onRetry={load}
          />
        </Card>
      </>
    );

  return (
    <>
      <BackLink />
      <PageHeader
        title={`${app.first_name} ${app.last_name}`}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">#{app.application_id}</span>
            <span>·</span>
            <span>Submitted {dateTime(app.created_at)}</span>
            <Badge value={app.status} />
          </span>
        }
        actions={
          <>
            <a
              href={buildUrl(
                `/applications/${encodeURIComponent(app.application_id)}/download-loan-agreement`,
              )}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-medium hover:bg-cream"
            >
              <FileDown className="h-4 w-4" /> Loan agreement
            </a>
            {isAdmin && !revealed && (
              <Button variant="secondary" onClick={reveal} loading={revealing}>
                <ShieldAlert className="h-4 w-4" /> Reveal sensitive
              </Button>
            )}
            {revealed && (
              <Button variant="secondary" onClick={() => setRevealed(null)}>
                <EyeOff className="h-4 w-4" /> Hide sensitive
              </Button>
            )}
            {/* {canEdit && !editing && (
              <Button onClick={startEdit}>
                <Pencil className="h-4 w-4" /> Edit
              </Button>
            )} */}
            {isAdmin && (
              <Button
                variant="ghost"
                className="text-coral-dark"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            )}
          </>
        }
      />

      {notice && (
        <div className="mb-4">
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      )}
      {revealed && (
        <div className="mb-4">
          <Alert tone="error">
            Sensitive data is visible. This reveal was recorded in the audit
            log.
          </Alert>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {editing && (
            <Card className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 border-moss/30 bg-lime/20 px-5 py-3 lg:top-4">
              <p className="text-sm text-ink">
                Editing. Blank fields are left unchanged. SSN, license and
                account numbers only change if you type a new value.
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button onClick={saveEdit} loading={saving}>
                  Save changes
                </Button>
              </div>
            </Card>
          )}

          {FIELD_GROUPS.map((group) => (
            <Card key={group.title}>
              <CardHeader
                title={group.title}
                action={
                  group.title === "Banking" && !editing ? (
                    <button
                      className="inline-flex items-center gap-1 text-xs text-ink-soft hover:text-ink"
                      onClick={() => setShowSecrets((s) => !s)}
                    >
                      {showSecrets ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                      Routing number
                    </button>
                  ) : undefined
                }
              />
              <dl className="grid grid-cols-1 gap-x-6 gap-y-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.fields.map((field) =>
                  editing && field.patch ? (
                    <EditField
                      key={field.key}
                      field={field}
                      value={form[field.patch] ?? ""}
                      onChange={(v) =>
                        setForm((f) => ({ ...f, [field.patch!]: v }))
                      }
                    />
                  ) : (
                    <div key={field.key} className="min-w-0">
                      <dt className="text-xs font-medium text-ink-soft">
                        {field.label}
                      </dt>
                      <dd className="mt-0.5 break-words text-sm text-ink">
                        {displayValue(
                          field,
                          app[field.key],
                          revealed,
                          showSecrets,
                        )}
                      </dd>
                    </div>
                  ),
                )}
              </dl>
            </Card>
          ))}
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader
              title="Status"
              subtitle="Changing status emails the applicant."
            />
            <div className="space-y-3 p-5">
              <Badge value={app.status} />
              {canEdit && (
                <>
                  <select
                    className={inputClass}
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                  >
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {statusLabel(s)}
                      </option>
                    ))}
                  </select>
                  <Button
                    className="w-full"
                    disabled={newStatus === app.status}
                    onClick={() => setConfirmStatus(true)}
                  >
                    Update status
                  </Button>
                </>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Bank verification"
              action={
                bv && canEdit && !bvEditing ? (
                  <button
                    className="text-xs font-medium text-moss hover:underline"
                    onClick={startBvEdit}
                  >
                    Edit
                  </button>
                ) : undefined
              }
            />
            {!bv ? (
              <p className="p-5 text-sm text-ink-soft">
                No bank verification submitted yet.
              </p>
            ) : bvEditing ? (
              <div className="space-y-3 p-5">
                <Field label="Full name">
                  <input
                    className={inputClass}
                    value={bvForm.full_name}
                    onChange={(e) =>
                      setBvForm((f) => ({ ...f, full_name: e.target.value }))
                    }
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    className={inputClass}
                    value={bvForm.email}
                    onChange={(e) =>
                      setBvForm((f) => ({ ...f, email: e.target.value }))
                    }
                  />
                </Field>
                <Field label="Bank">
                  <input
                    className={inputClass}
                    value={bvForm.bank_name}
                    onChange={(e) =>
                      setBvForm((f) => ({ ...f, bank_name: e.target.value }))
                    }
                  />
                </Field>
                <Field label="Account type">
                  <select
                    className={inputClass}
                    value={bvForm.account_type}
                    onChange={(e) =>
                      setBvForm((f) => ({ ...f, account_type: e.target.value }))
                    }
                  >
                    <option value="checking">Checking</option>
                    <option value="savings">Savings</option>
                  </select>
                </Field>
                <Field
                  label="Online banking username"
                  hint="Leave blank to keep current"
                >
                  <input
                    className={inputClass}
                    value={bvForm.online_banking_username}
                    onChange={(e) =>
                      setBvForm((f) => ({
                        ...f,
                        online_banking_username: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field
                  label="Online banking password"
                  hint="Leave blank to keep current"
                >
                  <input
                    className={inputClass}
                    value={bvForm.online_banking_password}
                    onChange={(e) =>
                      setBvForm((f) => ({
                        ...f,
                        online_banking_password: e.target.value,
                      }))
                    }
                  />
                </Field>
                <Field label="Verification status">
                  <select
                    className={inputClass}
                    value={bvForm.verification_status}
                    onChange={(e) =>
                      setBvForm((f) => ({
                        ...f,
                        verification_status: e.target.value,
                      }))
                    }
                  >
                    {VERIFICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {humanize(s)}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    variant="secondary"
                    onClick={() => setBvEditing(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={saveBv} loading={bvSaving}>
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <dl className="space-y-3 p-5 text-sm">
                <Row label="Status">
                  <Badge
                    value={bv.verification_status}
                    label={humanize(bv.verification_status)}
                  />
                </Row>
                <Row label="Name">{bv.full_name || "—"}</Row>
                <Row label="Email">{bv.email || "—"}</Row>
                <Row label="Bank">{bv.bank_name || "—"}</Row>
                <Row label="Account type">{humanize(bv.account_type)}</Row>
                <Row label="Username">{bv.online_banking_username || "—"}</Row>
                <Row label="Password">
                  <span className="inline-flex items-center gap-2">
                    {bv.online_banking_password
                      ? showBvPassword
                        ? bv.online_banking_password
                        : "••••••••"
                      : "—"}
                    {bv.online_banking_password && (
                      <button
                        className="text-ink-soft hover:text-ink"
                        onClick={() => setShowBvPassword((s) => !s)}
                        aria-label={
                          showBvPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showBvPassword ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </span>
                </Row>
                <Row label="Submitted">{dateTime(bv.created_at)}</Row>
              </dl>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Activity"
              subtitle={`${data.auditLog.length} event${data.auditLog.length === 1 ? "" : "s"}`}
            />
            {data.auditLog.length === 0 ? (
              <p className="p-5 text-sm text-ink-soft">No activity recorded.</p>
            ) : (
              <ol className="max-h-[480px] space-y-4 overflow-y-auto p-5">
                {data.auditLog.map((entry) => (
                  <li key={entry.id} className="border-l-2 border-line pl-3">
                    <p className="text-sm font-medium text-ink">
                      {humanize(entry.action.toLowerCase())}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {entry.performed_by} · {dateTime(entry.created_at)}
                    </p>
                    {entry.details && Object.keys(entry.details).length > 0 && (
                      <AuditDetails details={entry.details} />
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </aside>
      </div>

      <ConfirmModal
        open={confirmStatus}
        title="Update status?"
        message={
          <>
            Change status from <strong>{statusLabel(app.status)}</strong> to{" "}
            <strong>{statusLabel(newStatus)}</strong>. The applicant will get a
            status email.
          </>
        }
        confirmLabel="Update status"
        loading={statusSaving}
        onConfirm={saveStatus}
        onClose={() => setConfirmStatus(false)}
      />
      <ConfirmModal
        open={confirmDelete}
        title="Delete application?"
        message={
          <>
            This permanently deletes application{" "}
            <strong>#{app.application_id}</strong> for {app.first_name}{" "}
            {app.last_name}. This cannot be undone.
          </>
        }
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={doDelete}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}

function BackLink() {
  return (
    <Link
      href="/applications"
      className="mb-4 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink"
    >
      <ArrowLeft className="h-4 w-4" /> Applications
    </Link>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="min-w-0 break-words text-right text-ink">{children}</dd>
    </div>
  );
}

function AuditDetails({ details }: { details: Record<string, unknown> }) {
  const parts = Object.entries(details).map(([k, v]) => {
    const text = typeof v === "object" ? JSON.stringify(v) : String(v);
    return `${humanize(k)}: ${text}`;
  });
  return (
    <p className="mt-1 break-words text-xs text-stone-500">
      {parts.join(" · ")}
    </p>
  );
}

function EditField({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string;
  onChange: (v: string) => void;
}) {
  const hidden = field.sensitive || field.secret;
  return (
    <Field label={field.label}>
      {field.type === "select" ? (
        <select
          className={inputClass}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {!field.options?.includes(value) && (
            <option value={value}>{value ? humanize(value) : "—"}</option>
          )}
          {field.options?.map((o) => (
            <option key={o} value={o}>
              {humanize(o)}
            </option>
          ))}
        </select>
      ) : (
        <input
          className={inputClass}
          type={
            field.type === "date"
              ? "date"
              : field.type === "number" || field.type === "money"
                ? "number"
                : field.type === "email"
                  ? "email"
                  : "text"
          }
          step={field.type === "money" ? "0.01" : undefined}
          placeholder={hidden ? "Unchanged — type to replace" : undefined}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}
