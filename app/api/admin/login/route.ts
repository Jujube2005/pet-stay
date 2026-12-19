
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function jsonResponse(
  body: {
    success: boolean;
    message: string;
  },
  status = 200,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      {
        success: false,
        message: "Invalid request body. Please provide valid JSON.",
      },
      400,
    );
  }

  try {
    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return jsonResponse(
        {
          success: false,
          message: "Invalid request body.",
        },
        400,
      );
    }

    const username =
      "username" in body && typeof body.username === "string"
        ? body.username.trim()
        : "";

    const password =
      "password" in body && typeof body.password === "string"
        ? body.password
        : "";

    if (!username || !password) {
      return jsonResponse(
        {
          success: false,
          message: "Username and password are required.",
        },
        400,
      );
    }

    if (!verifyAdminCredentials(username, password)) {
      return jsonResponse(
        {
          success: false,
          message: "Invalid username or password.",
        },
        401,
      );
    }

    const supabase = createAdminClient();

    const { data: admin, error } = await supabase
      .from("admin_accounts")
      .select("admin_id, username")
      .eq("username", username)
      .maybeSingle();

    if (error) {
      console.error("Admin account lookup failed:", error);

      return jsonResponse(
        {
          success: false,
          message: "Unable to verify the administrator account.",
        },
        500,
      );
    }

    if (!admin) {
      return jsonResponse(
        {
          success: false,
          message: "Administrator account not found.",
        },
        403,
      );
    }

    const token = createAdminSessionToken(
      admin.username,
      admin.admin_id,
    );

    const response = jsonResponse({
      success: true,
      message: "Login successful.",
    });

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_SESSION_MAX_AGE,
    });

    return response;
  } catch (error) {
    console.error("Admin login error:", error);

    return jsonResponse(
      {
        success: false,
        message: "An unexpected error occurred during login.",
      },
      500,
    );
  }
}
