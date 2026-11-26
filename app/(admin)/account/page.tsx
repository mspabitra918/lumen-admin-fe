"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Card, CardHeader, ConfirmModal, PageHeader } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateTime, humanize } from "@/lib/format";

export default function AccountPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  async function deactivate() {
    setWorking(true);
    setError(null);
    try {
      await api.delete("/auth/delete");
      logout();
      router.replace("/login");
    } catch (err) {
      setError(errorMessage(err));
      setConfirm(false);
      setWorking(false);
    }
  }

  return (
    <>
      <PageHeader title="My account" />
      <div className="max-w-2xl space-y-6">
        <Card>
          <CardHeader title="Profile" />
          <dl className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-ink-soft">Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">Role</dt>
              <dd>{humanize(user.role)}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">Last login</dt>
              <dd>{dateTime(user.last_login)}</dd>
            </div>
          </dl>
        </Card>

        <Card className="border-rose-200">
          <CardHeader title="Deactivate account" subtitle="You'll be signed out and can't sign back in until an admin reactivates you." />
          <div className="space-y-3 p-5">
            {error && <Alert>{error}</Alert>}
            <Button variant="danger" onClick={() => setConfirm(true)}>
              Deactivate my account
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmModal
        open={confirm}
        title="Deactivate your account?"
        message="You will be signed out immediately. An admin will need to reactivate your account."
        confirmLabel="Deactivate"
        danger
        loading={working}
        onConfirm={deactivate}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}
