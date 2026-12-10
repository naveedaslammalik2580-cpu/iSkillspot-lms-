import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { getSession, getSessionRecord, type SessionPayload } from "./session";
import { can, isStaff, type Permission } from "./permissions";

/**
 * Server-only authorization guards. These are the single source of truth for
 * access control. UI hiding is cosmetic; every server action and page loader
 * calls one of these before touching data.
 */

export class AuthError extends Error {
  constructor(
    message: string,
    public code: "UNAUTHENTICATED" | "FORBIDDEN" = "FORBIDDEN"
  ) {
    super(message);
    this.name = "AuthError";
  }
}

/** Require any authenticated session. Redirects to /login if absent. */
export async function requireSession(options: { allowAdmission?: boolean } = {}): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "STUDENT" && session.admissionRequired && !options.allowAdmission) redirect("/admission");
  return session;
}

/** Require one of the given roles. */
export async function requireRole(
  ...roles: Role[]
): Promise<SessionPayload> {
  const session = await requireSession();
  if (!roles.includes(session.role)) {
    redirect("/forbidden");
  }
  return session;
}

/** Require staff (admin or super admin). */
export async function requireStaff(): Promise<SessionPayload> {
  const session = await requireSession();
  if (!isStaff(session.role)) redirect("/forbidden");
  return session;
}

/** Require a specific capability. Redirects to /forbidden if absent. */
export async function requirePermission(
  permission: Permission
): Promise<SessionPayload> {
  const session = await requireSession();
  if (!can(session.role, permission)) {
    redirect("/forbidden");
  }
  return session;
}

/**
 * Resolve the Student row that belongs to the current session.
 * Uses the per-request cached getSessionRecord() so the layout and page
 * share a single User + Student query instead of issuing a second round-trip.
 */
export async function requireStudentSelf(options: { allowAdmission?: boolean } = {}) {
  const record = await getSessionRecord();
  if (!record) redirect("/login");
  const { session, student } = record;
  if (session.role === "STUDENT" && session.admissionRequired && !options.allowAdmission) redirect("/admission");
  if (session.role !== "STUDENT" || !student) redirect("/forbidden");
  return { session, student };
}


