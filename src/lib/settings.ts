import { unstable_cache, revalidateTag } from "next/cache";
import { db } from "@/lib/db";

export const DEFAULT_SETTINGS: Record<string, string> = {
  instituteName: "iSkillSpot",
  logoUrl: "",
  contactEmail: "info@iskillspot.com",
  contactPhone: "",
  supportEmail: "",
  supportWhatsApp: "",
  address: "",
  studentIdPrefix: "ISP",
  currency: "PKR",
  timezone: "Asia/Karachi",
  passingScore: "70", // percent
  certMinProgress: "100",
  certMinAttendance: "80",
  certMinScore: "60",
};

const loadCachedSettings = unstable_cache(
  async (): Promise<Record<string, string>> => {
    const rows = await db.setting.findMany();
    const map: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const r of rows) map[r.key] = r.value;
    return map;
  },
  ["institute-settings"],
  { revalidate: 60, tags: ["settings"] }
);

export async function getSetting(
  key: string,
  fallback?: string
): Promise<string> {
  const map = await getSettings();
  if (key in map && map[key] !== undefined) return map[key];
  return fallback ?? DEFAULT_SETTINGS[key] ?? "";
}

export async function getSettings(): Promise<Record<string, string>> {
  return loadCachedSettings();
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  revalidateTag("settings");
}
