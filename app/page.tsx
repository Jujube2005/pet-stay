import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { hasEnvVars } from "@/lib/utils";

async function RoleHomeRedirect(): Promise<never> {
  await connection();

  if (!hasEnvVars) {
    redirect("/auth/login");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  redirect(
    data.claims.app_metadata?.account_type === "owner"
      ? "/owner/dashboard"
      : "/protected",
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <RoleHomeRedirect />
    </Suspense>
  );
}
