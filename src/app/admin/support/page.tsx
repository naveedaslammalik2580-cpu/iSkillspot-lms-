import Link from "next/link";
import { requireStaff } from "@/lib/auth/guards";
import { getSupportInbox, getSupportStatusCounts } from "@/lib/data/support";
import { supportCategoryLabel } from "@/lib/support";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { SupportTicketStatus } from "@prisma/client";

const TABS: { key: string; label: string; status?: SupportTicketStatus }[] = [
  { key: "ALL", label: "All" },
  { key: "OPEN", label: "Open", status: "OPEN" },
  { key: "ANSWERED", label: "Answered", status: "ANSWERED" },
  { key: "CLOSED", label: "Closed", status: "CLOSED" },
];

export default async function AdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireStaff();
  const sp = await searchParams;
  const activeTab = TABS.find((t) => t.key === sp.status) ?? TABS[0];
  const q = sp.q?.trim().slice(0, 120) || "";
  const pageParam = Number(sp.page) || 1;

  const [inbox, counts] = await Promise.all([
    getSupportInbox(activeTab.status, { q, page: pageParam }),
    getSupportStatusCounts(),
  ]);
  const { items: tickets, total, page, pageSize } = inbox;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function buildHref(next: { status?: string; q?: string; page?: number }) {
    const p = new URLSearchParams();
    const st = next.status !== undefined ? next.status : activeTab.status;
    const query = next.q !== undefined ? next.q : q;
    if (st) p.set("status", st);
    if (query) p.set("q", query);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    const qs = p.toString();
    return qs ? `/admin/support?${qs}` : "/admin/support";
  }

  return (
    <>
      <PageHeader title="Support" description="Student help requests — newest activity first" />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={buildHref({ status: tab.status ?? "", page: 1 })}
              className={cn(
                "rounded-md border px-3 py-1.5 text-sm font-medium",
                activeTab.key === tab.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-background hover:bg-muted"
              )}
            >
              {tab.label} ({counts[tab.key as keyof typeof counts]})
            </Link>
          ))}
        </div>
        <form action="/admin/support" className="flex gap-2">
          {activeTab.status && <input type="hidden" name="status" value={activeTab.status} />}
          <input
            aria-label="Search support tickets"
            name="q"
            defaultValue={q}
            placeholder="Subject, student name or ID"
            className="h-9 w-56 rounded-md border border-input bg-background px-3 text-sm"
          />
          <Button type="submit" variant="outline" size="sm">Search</Button>
        </form>
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          title={activeTab.status ? `No ${activeTab.label.toLowerCase()} tickets.` : "No support tickets yet."}
          hint="When a student asks for help from their Help & Support page, it will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Last message</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/support/${t.id}`} className="font-medium text-primary hover:underline">
                        {t.subject}
                      </Link>
                      {t.lastMessagePreview && (
                        <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">{t.lastMessagePreview}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {t.studentName}
                      <span className="block text-xs text-muted-foreground">{t.studentCode}</span>
                    </td>
                    <td className="px-4 py-3">{supportCategoryLabel(t.category)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(t.lastMessageAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-muted-foreground">
              <span>Page {page} of {totalPages} ({total} tickets)</span>
              <div className="flex gap-2">
                {page > 1 && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={buildHref({ page: page - 1 })}>Previous</Link>
                  </Button>
                )}
                {page < totalPages && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={buildHref({ page: page + 1 })}>Next</Link>
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
