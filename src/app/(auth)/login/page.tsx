import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { homePathFor } from "@/lib/auth/permissions";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    if (session.role === "STUDENT" && session.admissionRequired) {
      redirect("/admission");
    }
    redirect(homePathFor(session.role));
  }

  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
