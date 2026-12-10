"use client";

import { useState } from "react";
import { saveSettingsAction } from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type FieldDef = { key: string; label: string; placeholder?: string; type?: string };

const CONTACT_FIELDS: FieldDef[] = [
  { key: "instituteName", label: "Institute name", placeholder: "iSkillSpot" },
  { key: "contactEmail", label: "Contact email", type: "email", placeholder: "info@iskillspot.com" },
  { key: "contactPhone", label: "Contact phone", placeholder: "+92 300 1234567" },
  { key: "address", label: "Address", placeholder: "Shujabad, Punjab, Pakistan" },
  { key: "supportEmail", label: "Support email (shown on student Help page)", type: "email", placeholder: "support@iskillspot.com" },
  { key: "supportWhatsApp", label: "Support WhatsApp (shown on student Help page)", placeholder: "+92 300 1234567" },
];

const SYSTEM_FIELDS: FieldDef[] = [
  { key: "studentIdPrefix", label: "Student ID prefix", placeholder: "ISP" },
  { key: "currency", label: "Currency", placeholder: "PKR" },
  { key: "timezone", label: "Timezone", placeholder: "Asia/Karachi" },
  { key: "passingScore", label: "Quiz passing score (%)", type: "number", placeholder: "70" },
  { key: "certMinProgress", label: "Certificate: minimum course progress (%)", type: "number", placeholder: "100" },
  { key: "certMinScore", label: "Certificate: minimum quiz score (%)", type: "number", placeholder: "50" },
];

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await saveSettingsAction(new FormData(e.currentTarget));
    setBusy(false);
    setMsg(res.ok ? { text: "General settings saved.", ok: true } : { text: res.error ?? "Failed to save.", ok: false });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Institute &amp; Support Contact</CardTitle>
          <CardDescription>Displayed on the student Help &amp; Support page and official receipts.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {CONTACT_FIELDS.map((f) => (
            <div key={f.key} className="space-y-2">
              <Label htmlFor={f.key}>{f.label}</Label>
              <Input
                id={f.key}
                name={f.key}
                type={f.type ?? "text"}
                placeholder={f.placeholder}
                defaultValue={settings[f.key] ?? ""}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System &amp; Academic Rules</CardTitle>
          <CardDescription>Student ID formatting, locale, and certificate eligibility thresholds.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {SYSTEM_FIELDS.map((f) => (
            <div key={f.key} className="space-y-2">
              <Label htmlFor={f.key}>{f.label}</Label>
              <Input
                id={f.key}
                name={f.key}
                type={f.type ?? "text"}
                placeholder={f.placeholder}
                defaultValue={settings[f.key] ?? ""}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save general settings"}</Button>
        {msg && (
          <span className={msg.ok ? "text-sm text-green-700 dark:text-green-400" : "text-sm text-destructive"}>
            {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}
