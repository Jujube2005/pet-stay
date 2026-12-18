
import Link from "next/link";
import { Button } from "./ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { LogoutButton } from "./logout-button";

export async function AuthButton() {
  const user = await getCurrentUser();

  return user ? (
    <div className="flex items-center gap-4">
      <span>{user.username}</span>
      <LogoutButton />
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
