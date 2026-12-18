
import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  try {
    // 1. Read request body
    const body: unknown = await request.json();

    // 2. Validate request data
    if (
      typeof body !== "object" ||
      body === null ||
      !("username" in body) ||
      !("password" in body) ||
      typeof body.username !== "string" ||
      typeof body.password !== "string" ||
      body.username.length === 0 ||
      body.password.length === 0 ||
      body.username.length > 100 ||
      body.password.length > 200
    ) {
      return NextResponse.json(
        { message: "Invalid request" },
        {
          status: 400,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    // 3. Check received credentials without exposing passwords
    console.log("ADMIN SERVER CHECK:", {
      receivedUsernameLength: body.username.length,
      receivedUsernameIsAdmin: body.username === "admin",
      configuredUsernameIsAdmin:
        process.env.ADMIN_USERNAME === "admin",
      receivedPasswordLength: body.password.length,
      configuredPasswordIsExpected:
        process.env.ADMIN_PASSWORD === "1234578",
    });

    // 4. Verify admin credentials
    const isValid = verifyAdminCredentials(
      body.username,
      body.password,
    );

    if (!isValid) {
      return NextResponse.json(
        { message: "Invalid username or password" },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    // 5. Create signed admin session token
    const token = createAdminSessionToken(body.username);

    // 6. Prepare successful response
    const response = NextResponse.json(
      {
        message: "Login successful",
        redirectTo: "/admin/dashboard",
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );

    // 7. Set HttpOnly session cookie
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

    return NextResponse.json(
      { message: "Unable to process login request" },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
