import Link from "next/link";
import { requirePermission } from "@/lib/auth/guards";
import { listAccounts } from "@/lib/data/accounts";
import { EmptyState } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/status-badge";
import { AccountControls, CreateAdminDialog } from "./controls";
import { formatDate } from "@/lib/utils";
import { Search, UserPlus } from "lucide-react";

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requirePermission("account.manage");
  const sp = await searchParams;
  const result = await listAccounts(sp.q, Number(sp.page ?? 1));

  function href(page: number) {
    return `/admin/accounts?${new URLSearchParams({ q: sp.q ?? "", page: String(page) })}`;
  }
  function date(value: Date | null) {
    return value ? formatDate(value, { timeZone: "Asia/Karachi" }) : "Never";
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Accounts</h1>
          <p className="text-sm text-muted-foreground">
            {result.total} accounts you can manage
          </p>
        </div>

        <form method="GET" className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              aria-label="Search accounts by username or email"
              defaultValue={sp.q ?? ""}
              placeholder="Search username or email…"
              maxLength={254}
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <Button asChild variant="outline">
          <Link href="/admin/students/new">
            <UserPlus className="mr-1.5 h-4 w-4" /> Create student
          </Link>
        </Button>
        {session.role === "SUPER_ADMIN" && <CreateAdminDialog />}
      </div>

      {!result.rows.length ? (
        <EmptyState
          title="No accounts found."
          hint="Try another search or create a student or administrator as permitted."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-left text-muted-foreground">
                <tr>
                  {["Account", "Role", "Status", "Linked profile", "Created", "Last login", "Actions"].map((label) => (
                    <th key={label} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((user) => (
                  <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="font-medium">{user.username}</div>
                      <div className="text-xs text-muted-foreground">{user.email}</div>
                      {user.mustChangePassword && (
                        <div className="text-xs text-amber-600 dark:text-amber-400">
                          Password change required
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{user.role}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={user.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {user.student ? (
                        <Link className="block hover:underline" href={`/admin/students/${user.student.id}`}>
                          <span className="font-medium text-primary">{user.student.fullName}</span>
                          <span className="block text-xs text-muted-foreground">{user.student.studentId}</span>
                        </Link>
                      ) : user.role === "ADMIN" || user.role === "SUPER_ADMIN" ? (
                        <span className="text-muted-foreground">Administrator</span>
                      ) : (
                        <span className="text-muted-foreground">Profile missing</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{date(user.createdAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{date(user.lastLogin)}</td>
                    <td className="px-4 py-3">
                      <AccountControls userId={user.id} active={user.status === "ACTIVE"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
        {result.page > 1 && (
          <Link className="text-primary hover:underline" href={href(result.page - 1)}>
            Previous
          </Link>
        )}
        <span>
          Page {result.page} of {result.pages}
        </span>
        {result.page < result.pages && (
          <Link className="text-primary hover:underline" href={href(result.page + 1)}>
            Next
          </Link>
        )}
      </div>
    </>
  );
}
