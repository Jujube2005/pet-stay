
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

type RegisterBody = {
  username?: unknown;
  password?: unknown;
  role?: unknown;
};

export async function POST(request: Request) {
  let userId: string | null = null;

  try {
    let body: RegisterBody;

    try {
      body = (await request.json()) as RegisterBody;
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

    const username = body.username.trim();
    const usernameNormalized = username.toLowerCase();
    const password = body.password;

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 },
      );
    }

    if (body.role !== "Customer" && body.role !== "Property Owner") {
      return NextResponse.json(
        { error: "Invalid account type." },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();
    const passwordHash = await hashPassword(password);

    userId = randomUUID();

    const { error: insertError } = await supabase
      .from("app_users")
      .insert({
        user_id: userId,
        full_name: username,
        username,
        username_normalized: usernameNormalized,
        password_hash: passwordHash,
        role_name: body.role,
      });

    if (insertError) {
      console.error("Register account insert failed:", {
        code: insertError.code,
        message: insertError.message,
        details: insertError.details,
        hint: insertError.hint,
      });

      if (insertError.code === "23505") {
        return NextResponse.json(
          { error: "This username is already taken." },
          { status: 409 },
        );
      }

      throw new Error("ACCOUNT_CREATE_FAILED");
    }

    await createSession(userId);

    return NextResponse.json(
      {
        message: "Registration successful.",
        user: {
          userId,
          username,
          role: body.role,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Register API failed:", error);

    if (userId) {
      try {
        const supabase = createAdminClient();

        const { error: cleanupError } = await supabase
          .from("app_users")
          .delete()
          .eq("user_id", userId);

        if (cleanupError) {
          console.error("Register cleanup failed:", {
            code: cleanupError.code,
            message: cleanupError.message,
          });
        }
      } catch (cleanupError) {
        console.error("Register cleanup exception:", cleanupError);
      }
    }

    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 },
    );
  }
}
