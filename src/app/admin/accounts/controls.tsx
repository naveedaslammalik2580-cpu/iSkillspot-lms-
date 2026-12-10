"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAdminAction, resetAccountAction, setAccountActiveAction, type AccountResult } from "@/lib/actions/accounts";
import { sendResetLinkAction } from "@/lib/actions/password-recovery";
import { SendResetLinkButton } from "@/components/auth/send-reset-link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldPlus, X } from "lucide-react";

function TemporaryCredential({ value, dismiss }: { value: string; dismiss: () => void }) {
  return (
    <div className="space-y-2 rounded-md border border-border bg-muted/40 p-3">
      <p className="text-xs text-muted-foreground">
        Share privately. Expires in 24 hours; must be changed at first login.
      </p>
      <Input type="password" value={value} readOnly autoComplete="off" aria-label="One-time temporary password" />
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(value)}>
          Copy temporary password
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={dismiss}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}

export function AccountControls({ userId, active }: { userId: string; active: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [temp, setTemp] = useState("");

  async function perform(reset: boolean) {
    if (!window.confirm(reset ? "Reset this password and sign out existing sessions?" : `${active ? "Deactivate" : "Activate"} this account and invalidate existing sessions?`)) return;
    setPending(true); setError(""); setTemp("");
    try {
      const result: AccountResult = reset ? await resetAccountAction(userId) : await setAccountActiveAction(userId, !active);
      if (result.ok) { setTemp(result.tempPassword ?? ""); router.refresh(); }
      else setError(result.error);
    } catch { setError("Unable to update account. Please try again."); }
    finally { setPending(false); }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-nowrap items-center gap-1.5">
        <Button type="button" size="sm" variant="outline" className="whitespace-nowrap" disabled={pending} onClick={() => perform(true)}>
          Reset password
        </Button>
        <Button type="button" size="sm" variant="outline" className="whitespace-nowrap" disabled={pending} onClick={() => perform(false)}>
          {active ? "Deactivate" : "Activate"}
        </Button>
        <SendResetLinkButton onSend={() => sendResetLinkAction(userId)} />
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {temp && <TemporaryCredential value={temp} dismiss={() => setTemp("")} />}
    </div>
  );
}

export function CreateAdminDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true); setError("");
    try {
      const result = await createAdminAction({
        username: String(data.get("username") ?? ""),
        email: String(data.get("email") ?? ""),
      });
      if (result.ok && result.tempPassword && result.username) {
        setCreated({ username: result.username, password: result.tempPassword });
        form.reset();
        router.refresh();
      } else if (!result.ok) {
        setError(result.error);
      }
    } catch {
      setError("Unable to create administrator. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function close() {
    setOpen(false);
    setError("");
    setCreated(null);
  }

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <ShieldPlus className="mr-1.5 h-4 w-4" /> Create admin
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-admin-title"
        >
          <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="create-admin-title" className="text-lg font-semibold">
                Create administrator
              </h2>
              <Button type="button" variant="ghost" size="icon" aria-label="Close dialog" onClick={close}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-username">Username</Label>
                <Input id="admin-username" name="username" minLength={3} maxLength={50} required autoComplete="off" placeholder="e.g. admin.ali" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Email</Label>
                <Input id="admin-email" name="email" type="email" maxLength={254} required autoComplete="off" placeholder="ali@iskillspot.com" />
              </div>

              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={close}>Cancel</Button>
                <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create ADMIN"}</Button>
              </div>
            </form>

            {created && (
              <div className="mt-4 space-y-2 border-t border-border pt-4">
                <p className="text-sm">
                  Created username: <strong>{created.username}</strong>
                </p>
                <TemporaryCredential value={created.password} dismiss={() => setCreated(null)} />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
