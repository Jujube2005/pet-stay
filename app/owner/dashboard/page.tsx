import { LogoutButton } from "@/components/logout-button";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

async function OwnerDashboardContent() {
  await connection();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/auth/login?accountType=owner");
  }

  if (data.claims.app_metadata?.account_type !== "owner") {
    redirect("/protected");
  }

  const username = data.claims.user_metadata?.username;

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-lg border p-6">
        <h1 className="text-2xl font-semibold">Owner Dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Welcome, {typeof username === "string" ? username : "Owner"}.
        </p>
        <div className="mt-6">
          <LogoutButton redirectTo="/auth/login?accountType=owner" />
        </div>
      </section>
    </main>
  );
}

export default function OwnerDashboardPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading dashboard...</p>}>
      <OwnerDashboardContent />
    </Suspense>
  );
}
