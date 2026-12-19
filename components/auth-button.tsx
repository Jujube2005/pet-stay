
import Link from "next/link";
import { Button } from "./ui/button";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";

export async function AuthButton() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;
  const accountType =
    user?.app_metadata?.account_type === "owner" ? "owner" : "customer";
  const username =
    typeof user?.user_metadata?.username === "string"
      ? user.user_metadata.username
      : "Account";

  return user ? (
    <div className="flex items-center gap-4">
      Hey, {username}!
      <LogoutButton
        redirectTo={
          accountType === "owner"
            ? "/auth/login?accountType=owner"
            : "/auth/login"
        }
      />
    </div>
  ) : (
    <div className="flex gap-2">
      <Button asChild size="sm" variant="outline">
        <Link href="/auth/login">Login</Link>
      </Button>

      <Button asChild size="sm" variant="default">
        <Link href="/auth/sign-up">Register</Link>
      </Button>
    </div>
  );
}
