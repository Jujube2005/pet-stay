import { NextRequest, NextResponse } from "next/server";
import {
  getAuthEmailForUsername,
  normalizeProfileEmail,
  normalizeUsername,
} from "@/lib/account-auth";
import { createAdminClient } from "@/lib/supabase/admin";

function jsonResponse(
  body: { success: boolean; message: string },
  status = 200,
) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      { success: false, message: "Invalid request body." },
      400,
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return jsonResponse(
      { success: false, message: "Invalid request body." },
      400,
    );
  }

  const firstName =
    "firstName" in body && typeof body.firstName === "string"
      ? body.firstName.trim()
      : "";
  const lastName =
    "lastName" in body && typeof body.lastName === "string"
      ? body.lastName.trim()
      : "";
  const rawUsername =
    "username" in body && typeof body.username === "string"
      ? body.username
      : "";
  const username = normalizeUsername(rawUsername);
  const rawProfileEmail =
    "profileEmail" in body && typeof body.profileEmail === "string"
      ? body.profileEmail
      : "";
  const profileEmail = normalizeProfileEmail(rawProfileEmail);
  const password =
    "password" in body && typeof body.password === "string"
      ? body.password
      : "";
  const accountType =
    "accountType" in body &&
    (body.accountType === "customer" || body.accountType === "owner")
      ? body.accountType
      : null;

  if (!username) {
    return jsonResponse(
      {
        success: false,
        message:
          "Username must be 3-30 characters and use letters, numbers, dots, underscores, or hyphens.",
      },
      400,
    );
  }

  if (
    !firstName ||
    firstName.length > 50 ||
    !lastName ||
    lastName.length > 50
  ) {
    return jsonResponse(
      {
        success: false,
        message: "First name and last name are required (50 characters maximum).",
      },
      400,
    );
  }

  if (profileEmail === null) {
    return jsonResponse(
      { success: false, message: "Enter a valid email address or leave it blank." },
      400,
    );
  }

  if (password.length < 6 || password.length > 128) {
    return jsonResponse(
      { success: false, message: "Password must be between 6 and 128 characters." },
      400,
    );
  }

  if (!accountType) {
    return jsonResponse(
      { success: false, message: "Invalid account type." },
      400,
    );
  }

  try {
    const supabase = createAdminClient();
    const { data: created, error: createError } =
      await supabase.auth.admin.createUser({
        email: getAuthEmailForUsername(username),
        password,
        email_confirm: true,
        user_metadata: {
          username,
          first_name: firstName,
          last_name: lastName,
          full_name: `${firstName} ${lastName}`,
          ...(profileEmail ? { mock_email: profileEmail } : {}),
        },
      });

    if (createError) {
      if (createError.code === "email_exists") {
        return jsonResponse(
          { success: false, message: "That username is already taken." },
          409,
        );
      }

      console.error("Account registration failed:", createError);
      return jsonResponse(
        { success: false, message: "Unable to create the account." },
        500,
      );
    }

    const { data: updated, error: metadataError } =
      await supabase.auth.admin.updateUserById(created.user.id, {
        app_metadata: {
          ...created.user.app_metadata,
          account_type: accountType,
          username,
        },
      });

    if (metadataError) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(
        created.user.id,
      );
      if (deleteError) {
        console.error(
          "Could not remove account after role assignment failed:",
          deleteError,
        );
      }
      console.error("Account role assignment failed:", metadataError);
      return jsonResponse(
        { success: false, message: "Unable to assign the account type." },
        500,
      );
    }

    if (
      updated.user.app_metadata.account_type !== accountType ||
      updated.user.app_metadata.username !== username
    ) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(
        created.user.id,
      );
      if (deleteError) {
        console.error("Could not remove account with missing role:", deleteError);
      }
      return jsonResponse(
        { success: false, message: "Unable to verify the account type." },
        500,
      );
    }

    return jsonResponse({
      success: true,
      message: "Account created successfully.",
    });
  } catch (error: unknown) {
    console.error("Account registration failed:", error);
    return jsonResponse(
      { success: false, message: "Unable to create the account." },
      500,
    );
  }
}
