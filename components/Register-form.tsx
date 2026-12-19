
"use client";

import { cn } from "@/lib/utils";
import {
  normalizeProfileEmail,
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

export function SignUpForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const searchParams = useSearchParams();
  const queryAccountType =
    searchParams.get("accountType") === "owner" ? "owner" : "customer";
  const [accountType, setAccountType] =
    useState<AccountType>(queryAccountType);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setIsLoading(true);
    setError(null);

    try {
      const normalizedFirstName = firstName.trim();
      const normalizedLastName = lastName.trim();
      if (
        !normalizedFirstName ||
        normalizedFirstName.length > 50 ||
        !normalizedLastName ||
        normalizedLastName.length > 50
      ) {
        throw new Error("First name and last name are required (50 characters maximum).");
      }

      const normalizedUsername = normalizeUsername(username);
      if (!normalizedUsername) {
        throw new Error(
          "Username must be 3-30 characters and use letters, numbers, dots, underscores, or hyphens.",
        );
      }

      const normalizedEmail = normalizeProfileEmail(profileEmail);
      if (normalizedEmail === null) {
        throw new Error("Enter a valid email address or leave it blank.");
      }

      if (password !== repeatPassword) {
        throw new Error("Passwords do not match.");
      }

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: normalizedFirstName,
          lastName: normalizedLastName,
          username: normalizedUsername,
          profileEmail: normalizedEmail,
          password,
          accountType,
        }),
      });
      const result: unknown = await response.json();
      const message =
        typeof result === "object" &&
        result !== null &&
        "message" in result &&
        typeof result.message === "string"
          ? result.message
          : "Registration failed.";

      if (!response.ok) throw new Error(message);

      const accountParam =
        accountType === "owner" ? "&accountType=owner" : "";
      router.push(`/auth/login?registered=1${accountParam}`);
      router.refresh();
    } catch (error: unknown) {
      setError(
        error instanceof Error ? error.message : "Registration failed.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const inputClassName =
    "border-[#C8877F]/60 bg-[#F8F6F0] text-[#5B3C31] placeholder:text-[#5B3C31]/60 focus-visible:ring-[#C8877F]";

  return (
    <div
      className={cn("flex flex-col gap-6 text-[#5B3C31]", className)}
      {...props}
    >
      <Card className="border-[#C8877F]/40 bg-[#F8F6F0] text-[#5B3C31]">
        <CardHeader>
          <CardTitle className="text-2xl">
            {accountType === "owner"
              ? "Owner Registration"
              : "Customer Registration"}
          </CardTitle>
          <CardDescription>
            {accountType === "owner"
              ? "Create a PetStay owner account"
              : "Create a PetStay customer account"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSignUp}>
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
                <Label htmlFor="first-name">First Name</Label>
                <Input
                  id="first-name"
                  type="text"
                  autoComplete="given-name"
                  maxLength={50}
                  placeholder="Enter your first name"
                  className={inputClassName}
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="last-name">Last Name</Label>
                <Input
                  id="last-name"
                  type="text"
                  autoComplete="family-name"
                  maxLength={50}
                  placeholder="Enter your last name"
                  className={inputClassName}
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  autoComplete="username"
                  minLength={3}
                  maxLength={30}
                  pattern="[a-zA-Z0-9][a-zA-Z0-9._\x2d]{2,29}"
                  title="Use 3-30 letters, numbers, dots, underscores, or hyphens."
                  placeholder="Choose a username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={inputClassName}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="profile-email">Email (optional)</Label>
                <Input
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className={inputClassName}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={128}
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClassName}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="repeat-password">
                  Confirm Password
                </Label>
                <Input
                  id="repeat-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={128}
                  placeholder="Confirm your password"
                  required
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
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
                {isLoading ? "Creating account..." : "Register"}
              </Button>
            </div>

            <div className="mt-4 text-center text-sm">
              Already have an account?{" "}
              <Link
                href={`/auth/login?accountType=${accountType}`}
                className="text-[#5B3C31] underline underline-offset-4"
              >
                Login
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
