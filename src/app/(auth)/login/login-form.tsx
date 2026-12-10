"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginAction, type ActionState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/auth/password-input";
import Image from "next/image";

const initial: ActionState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initial);
  // Controlled identifier: React resets uncontrolled form fields after
  // an action round-trip, which used to wipe the typed username after
  // every failed attempt. (The password field intentionally clears.)
  const [identifier, setIdentifier] = useState("");
  const params = useSearchParams();
  const justReset =
    params.get("reset") === "1" || params.get("recovered") === "1";
  const justVerified = params.get("verified") === "1";
  const sessionExpired = params.get("expired") === "1";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-accent to-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src="/logo.png"
            alt="iSkillSpot"
            width={640}
            height={640}
            className="mb-4 h-28 w-28 rounded-2xl"
            priority
          />
          <h1 className="sr-only">iSkillSpot</h1>
          <p className="text-sm text-muted-foreground">
            Learning Management System
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold">Sign in</h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Sign in with your registered email or institute credentials.
          </p>

          {justReset && (
            <p className="mb-4 rounded-md bg-green-500/10 px-3 py-2 text-sm text-green-700 dark:text-green-400">
              Your password has been reset. Sign in with your new password.
            </p>
          )}
          {justVerified && !justReset && (
            <p className="mb-4 rounded-md bg-green-500/10 px-3 py-2 text-sm text-green-700 dark:text-green-400">
              Your email has been verified. Sign in to continue.
            </p>
          )}
          {sessionExpired && !justReset && !justVerified && (
            <p className="mb-4 rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
              Your session has expired. Please sign in again.
            </p>
          )}

          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="identifier">Username / Email / Student ID</Label>
              <Input
                id="identifier"
                name="identifier"
                autoComplete="username"
                placeholder="e.g. admin@iskillspot.com or ISP-2026-0001"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link
                  href="/forgot-password"
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="current-password"
                required
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                name="remember"
                className="h-4 w-4 rounded border-input"
              />
              Remember me for 30 days
            </label>

            {state.error && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {state.error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="mt-5 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            New student?{" "}
            <Link
              href="/register"
              className="font-medium text-primary hover:underline"
            >
              Apply for admission
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
