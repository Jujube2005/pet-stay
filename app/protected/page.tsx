
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

// This page requires a user-specific session lookup.
export const instant = false;

export default async function ProtectedPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  if (!["Customer", "Property Owner"].includes(user.role)) {
    redirect("/auth/login");
  }

  return (
    <main className="flex-1 w-full flex flex-col gap-6">
      <div className="rounded-md border p-4">
        <h1 className="text-2xl font-bold mb-4">
          Your Account
        </h1>

        <div className="space-y-3 text-sm">
          <p>
            <strong>Username:</strong> {user.username}
          </p>

          <p>
            <strong>Role:</strong> {user.role}
          </p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        You are logged in and viewing a protected page.
      </p>
    </main>
  );
}
