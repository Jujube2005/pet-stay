
import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const SESSION_COOKIE_NAME = "petstay_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const supabase = createAdminClient();

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() + SESSION_MAX_AGE * 1000,
  ).toISOString();

  const { error } = await supabase.from("app_sessions").insert({
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt,
  });

  if (error) {
    throw new Error("Unable to create session.");
  }

  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function getCurrentUser() {
  // Wait until an actual request is available before reading
  // the session cookie or accessing the current time.
  await connection();

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return null;
  }

  const supabase = createAdminClient();
  const tokenHash = hashToken(token);

  const { data: session, error: sessionError } = await supabase
    .from("app_sessions")
    .select("user_id")
    .eq("token_hash", tokenHash)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (sessionError || !session) {
    return null;
  }

  const { data: account, error: accountError } = await supabase
    .from("app_users")
    .select("username, full_name, role_name, is_active")
    .eq("user_id", session.user_id)
    .maybeSingle();

  if (accountError || !account || !account.is_active) {
    return null;
  }

  return {
    userId: session.user_id,
    username: account.username,
    fullName: account.full_name,
    role: account.role_name,
  };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token && /^[a-f0-9]{64}$/.test(token)) {
    const supabase = createAdminClient();

    await supabase
      .from("app_sessions")
      .delete()
      .eq("token_hash", hashToken(token));
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}
