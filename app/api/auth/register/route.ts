import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const username = String(body.username ?? "").trim();
    const firstName = String(body.firstName ?? "").trim();
    const lastName = String(body.lastName ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const accountType = String(body.accountType ?? "");

    if (!username || !firstName || !lastName || !email || !password) {
      return NextResponse.json(
        { error: "Please complete all required fields." },
        { status: 400 },
      );
    }

    if (!USERNAME_REGEX.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username must be 3-30 characters and contain only letters, numbers, and underscores.",
        },
        { status: 400 },
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 },
      );
    }

    if (!["Customer", "Property Owner"].includes(accountType)) {
      return NextResponse.json(
        { error: "Invalid account type." },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();
    const fullName = `${firstName} ${lastName}`;

    // Create Auth user.
    // The database trigger creates profiles and user_roles.
    const { error: authError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          username,
          full_name: fullName,
          account_type: accountType,
        },
        app_metadata: {
          account_type: accountType,
        },
      });

    if (authError) {
      console.error("Supabase Auth registration error:", authError);

      const message = authError.message.toLowerCase();
      const isDuplicate =
        message.includes("already") ||
        message.includes("duplicate") ||
        message.includes("unique");

      return NextResponse.json(
        {
          error: isDuplicate
            ? "Username or email is already registered."
            : authError.message,
        },
        { status: isDuplicate ? 409 : 400 },
      );
    }

    return NextResponse.json(
      { message: "Account created successfully." },
      { status: 201 },
    );
  } catch (error: unknown) {
    console.error("Registration error:", error);

    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 },
    );
  }
}