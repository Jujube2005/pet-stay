
"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import {
  getAuthEmailForUsername,
  normalizeUsername,
  type AccountType,
} from "@/lib/account-auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const searchParams = useSearchParams();
  const queryAccountType =
    searchParams.get("accountType") === "owner" ? "owner" : "customer";
  const [accountType, setAccountType] =
    useState<AccountType>(queryAccountType);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const inputClassName =
    "border-[#C8877F]/60 bg-[#F8F6F0] text-[#5B3C31] placeholder:text-[#5B3C31]/60 focus-visible:ring-[#C8877F]";

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setIsLoading(true);
    setError(null);

    try {
      const normalizedUsername = normalizeUsername(username);
      if (!normalizedUsername) {
        throw new Error(
          "Enter your username (not an email): use 3-30 letters, numbers, dots, underscores, or hyphens.",
        );
      }

      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: getAuthEmailForUsername(normalizedUsername),
        password,
      });

      if (error) throw error;

      const signedInAs =
        data.user.app_metadata.account_type === "owner" ? "owner" : "customer";
      if (signedInAs !== accountType) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
        throw new Error(
          `This account is registered as a ${signedInAs}. Please switch account type.`,
        );
      }

      router.push(
        accountType === "owner" ? "/owner/dashboard" : "/protected",
      );
      router.refresh();
    } catch (error: unknown) {
      setError(
        error instanceof Error ? error.message : "Login failed"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={cn("flex flex-col gap-6 text-[#5B3C31]", className)}
      {...props}
    >
      <Card className="border-[#C8877F]/40 bg-[#F8F6F0] text-[#5B3C31]">
        <CardHeader>
          <CardTitle className="text-2xl">
            {accountType === "owner" ? "Owner Login" : "Customer Login"}
          </CardTitle>
          <CardDescription className="text-[#5B3C31]">
            {accountType === "owner"
              ? "Login to manage your property"
              : "Login to your PetStay customer account"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleLogin}>
            <div className="flex flex-col gap-6">
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Account type</legend>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#efe8e1] p-1">
                  {([
                    ["customer", "Customer"],
                    ["owner", "Property Owner"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={accountType === value}
                      disabled={isLoading}
                      onClick={() => setAccountType(value)}
                      className={`min-h-10 rounded-lg px-2 text-sm font-medium transition ${accountType === value ? "bg-white text-[#63463F] shadow-sm" : "text-[#806a61] hover:bg-white/60"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                  disabled={isLoading}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={inputClassName}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClassName}
                />
              </div>

              {error && (
                <p className="text-sm text-red-500">{error}</p>
              )}

              <Button
                type="submit"
                className="w-full bg-[#C8877F] text-[#5B3C31] hover:bg-[#C8877F]/90"
                disabled={isLoading}
              >
                {isLoading ? "Logging in..." : "Login"}
              </Button>
            </div>

            {searchParams.get("registered") === "1" &&
              queryAccountType === accountType && (
                <p className="mt-4 text-sm text-green-600" role="status">
                  Registration successful. You can now log in.
                </p>
              )}

            <div className="mt-4 text-center text-sm">
              Don&apos;t have an account?{" "}
              <Link
                href={`/auth/sign-up?accountType=${accountType}`}
                className="text-[#5B3C31] underline underline-offset-4"
              >
                Register
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
