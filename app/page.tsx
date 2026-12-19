import { redirect } from "next/navigation";
import { connection } from "next/server";

import GuestHomePage from "@/components/home-page";
import { createClient } from "@/lib/supabase/server";
import { hasEnvVars } from "@/lib/utils";

export default async function HomePage() {
  await connection();

  // Keep the public homepage available when Supabase is not configured.
  if (!hasEnvVars) {
    return <GuestHomePage />;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  // Guests can still browse the original PetStay homepage.
  if (error || !data?.claims) {
    return <GuestHomePage />;
  }

  // Redirect authenticated users to their own account area.
  const accountType = data.claims.app_metadata?.account_type;

  if (accountType === "owner") {
    redirect("/owner/dashboard");
  }

  redirect("/protected");
}
