
import { NextResponse } from "next/server";

import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";


type LoginBody = {
  username?: unknown;
  password?: unknown;
};

export async function POST(request: Request) {
  try {
    let body: LoginBody;

    try {
      body = (await request.json()) as LoginBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 },
      );
    }

    if (
      typeof body.username !== "string" ||
      typeof body.password !== "string"
    ) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 },
      );
    }

    const usernameNormalized = body.username.trim().toLowerCase();
    const password = body.password;

    if (!usernameNormalized || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();

    const { data: account, error: accountError } = await supabase
      .from("app_users")
      .select(
        "user_id, username, full_name, password_hash, role_name, is_active",
      )
      .eq("username_normalized", usernameNormalized)
      .maybeSingle();

    if (
      accountError ||
      !account ||
      !account.is_active ||
      !(await verifyPassword(password, account.password_hash))
    ) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 },
      );
    }

    await createSession(account.user_id);

    return NextResponse.json({
      message: "Login successful.",
      user: {
        userId: account.user_id,
        username: account.username,
        role: account.role_name,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to log in. Please try again." },
      { status: 500 },
    );
  }
}
