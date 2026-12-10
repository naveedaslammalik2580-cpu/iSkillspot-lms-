"use client";
import { useState } from "react";
import Link from "next/link";
import { ActionForm } from "./forms";
import {
  reviewAdmissionAction,
  saveAdmissionSettingsAction,
} from "@/lib/actions/admissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
type Course = {
  id: string;
  title: string;
  defaultFee: number | null;
  admissionPayment: number | null;
  admissionsOpen?: boolean;
  batches: { id: string; name: string }[];
};
const selectClass = "h-11 w-full rounded-md border bg-background px-3";
export function ReviewForm({
  id,
  courseId,
  batchId,
  courses,
  total,
  minimum,
}: {
  id: string;
  courseId: string;
  batchId: string;
  courses: Course[];
  total: number;
  minimum: number;
}) {
  const [decision, setDecision] = useState("APPROVE"),
    [selected, setSelected] = useState(courseId);
  const course = courses.find((c) => c.id === selected);
  return (
    <ActionForm action={reviewAdmissionAction} label="Save admission decision">
      <input type="hidden" name="id" value={id} />
      <div className="space-y-2">
        <Label htmlFor="decision">Decision</Label>
        <select
          id="decision"
          name="decision"
          className={selectClass}
          value={decision}
          onChange={(e) => setDecision(e.target.value)}
        >
          <option value="APPROVE">Approve admission</option>
          <option value="INFORMATION_REQUESTED">
            Request further information
          </option>
          <option value="REJECTED">Reject admission</option>
        </select>
      </div>
      {decision === "APPROVE" ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="courseId">Confirm course</Label>
            <select
              id="courseId"
              name="courseId"
              className={selectClass}
              required
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">Select course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <p className="text-sm text-muted-foreground">
            Course fee: {selected === courseId ? total : course?.defaultFee}.
            Required payment:{" "}
            {selected === courseId ? minimum : course?.admissionPayment}.
          </p>
          <div className="space-y-2">
            <Label htmlFor="batchId">Assign batch</Label>
            <select
              key={selected}
              id="batchId"
              name="batchId"
              required
              defaultValue={selected === courseId ? batchId : ""}
              className={selectClass}
            >
              <option value="">Select a batch</option>
              {course?.batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Received payment amount</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              min="0"
              step="0.01"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="method">Verified payment method</Label>
            <select id="method" name="method" className={selectClass} required>
              <option value="BANK_TRANSFER">Bank transfer</option>
              <option value="ONLINE">
                Easypaisa / JazzCash / online transfer
              </option>
              <option value="CASH">Cash</option>
              <option value="CHEQUE">Cheque</option>
              <option value="CARD">Card</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reference">
              Actual transaction reference / receipt number
            </Label>
            <Input
              id="reference"
              name="reference"
              minLength={3}
              maxLength={200}
              required
            />
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input className="mt-1" type="checkbox" name="installments" />
            Approve the remaining balance on installments
          </label>
          <label className="flex items-start gap-2 rounded-lg border p-3 text-sm">
            <input className="mt-1" type="checkbox" name="verified" required />I
            verified the actual transaction in the official payment account or
            cash receipt. A screenshot alone is insufficient.
          </label>
        </>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="note">
            {decision === "REJECTED"
              ? "Reason for rejection"
              : "Information needed"}
          </Label>
          <textarea
            id="note"
            name="note"
            required
            minLength={5}
            maxLength={1000}
            rows={4}
            className="w-full rounded-md border bg-background p-3"
          />
        </div>
      )}
    </ActionForm>
  );
}
type PaymentMethodItem = { name: string; method: string; account: string };

const PAYMENT_TYPES = [
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "ONLINE", label: "Easypaisa / JazzCash / Online" },
  { value: "CASH", label: "Cash at institute" },
  { value: "CARD", label: "Card" },
  { value: "OTHER", label: "Other" },
];

export function AdmissionSettingsForm({
  settings,
  courses,
}: {
  settings: {
    open: boolean;
    whatsapp: string;
    instructions: string;
    methods: PaymentMethodItem[];
  };
  courses: Course[];
}) {
  const [methods, setMethods] = useState<PaymentMethodItem[]>(
    settings.methods.length > 0
      ? settings.methods
      : [{ name: "", method: "BANK_TRANSFER", account: "" }]
  );

  function updateMethod(index: number, patch: Partial<PaymentMethodItem>) {
    setMethods((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  }

  function addMethod() {
    setMethods((prev) => [...prev, { name: "", method: "ONLINE", account: "" }]);
  }

  function removeMethod(index: number) {
    setMethods((prev) => prev.filter((_, i) => i !== index));
  }

  const serializedMethods = JSON.stringify(
    methods.filter((m) => m.name.trim() || m.account.trim())
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Online Admissions &amp; Payment Setup</CardTitle>
        <CardDescription>
          Controls the website enrollment form (enroll.html) and student portal admissions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ActionForm
          action={saveAdmissionSettingsAction}
          label="Save admission settings"
        >
          <label className="flex items-center gap-2 rounded-md border border-border bg-muted/30 p-3 text-sm font-medium">
            <input type="checkbox" name="open" defaultChecked={settings.open} className="h-4 w-4" />
            Open public student admissions
          </label>

          <div className="space-y-2">
            <Label htmlFor="whatsapp">
              Official admin WhatsApp (with country code) *
            </Label>
            <Input
              id="whatsapp"
              name="whatsapp"
              placeholder="+92 300 1234567"
              defaultValue={settings.whatsapp}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="instructions">Admission instructions</Label>
            <textarea
              id="instructions"
              name="instructions"
              placeholder="Pay the admission fee using one of the accounts below and send the screenshot on WhatsApp."
              defaultValue={settings.instructions}
              rows={3}
              maxLength={2000}
              className="w-full rounded-md border border-input bg-background p-3 text-sm"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Label>Official payment methods *</Label>
                <p className="text-xs text-muted-foreground">
                  Students see these accounts after submitting their admission form.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addMethod}>
                <Plus className="mr-1 h-4 w-4" /> Add method
              </Button>
            </div>
            <input type="hidden" name="methods" value={serializedMethods} />
            <div className="space-y-3">
              {methods.map((m, idx) => (
                <div key={idx} className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-12">
                  <div className="space-y-1 sm:col-span-4">
                    <Label className="text-xs">Account / Bank name</Label>
                    <Input
                      value={m.name}
                      onChange={(e) => updateMethod(idx, { name: e.target.value })}
                      placeholder="e.g. Meezan Bank"
                      required
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-3">
                    <Label className="text-xs">Type</Label>
                    <select
                      value={m.method}
                      onChange={(e) => updateMethod(idx, { method: e.target.value })}
                      className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      {PAYMENT_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1 sm:col-span-4">
                    <Label className="text-xs">Account title &amp; number / IBAN</Label>
                    <Input
                      value={m.account}
                      onChange={(e) => updateMethod(idx, { account: e.target.value })}
                      placeholder="iSkillSpot — 0300-1234567"
                      required
                    />
                  </div>
                  <div className="flex items-end sm:col-span-1">
                    {methods.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove payment method"
                        onClick={() => removeMethod(idx)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-semibold">Courses accepting admissions</h3>
            {courses.map((c) => (
              <div
                key={c.id}
                className="grid items-center gap-3 rounded-md border border-border p-3 sm:grid-cols-2"
              >
                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      name={`open:${c.id}`}
                      defaultChecked={c.admissionsOpen}
                      className="h-4 w-4"
                    />
                    {c.title}
                  </label>
                  <p className="pl-6 text-xs text-muted-foreground">
                    {c.defaultFee != null ? (
                      <>Course fee: {c.defaultFee.toLocaleString()}</>
                    ) : (
                      <>
                        Course fee not set —{" "}
                        <Link href={`/admin/courses/${c.id}/edit`} className="text-primary underline">
                          Set fee
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                <div>
                  <Label htmlFor={`payment:${c.id}`} className="text-xs">
                    Required admission payment
                  </Label>
                  <Input
                    id={`payment:${c.id}`}
                    name={`payment:${c.id}`}
                    type="number"
                    min="0"
                    step="1"
                    placeholder="5000"
                    defaultValue={c.admissionPayment ?? ""}
                  />
                </div>
              </div>
            ))}
          </div>
        </ActionForm>
      </CardContent>
    </Card>
  );
}
