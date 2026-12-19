
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function jsonResponse(
  body: {
    success: boolean;
    message: string;
    data?: unknown;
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

export async function PATCH(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

    if (!token) {
      return jsonResponse(
        { success: false, message: "Authentication required." },
        401,
      );
    }

    const session = verifyAdminSessionToken(token);

    if (!session) {
      return jsonResponse(
        { success: false, message: "Your session is invalid or has expired." },
        401,
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        { success: false, message: "Invalid request body. Please provide valid JSON." },
        400,
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return jsonResponse(
        { success: false, message: "Invalid request body." },
        400,
      );
    }

    const propertyId =
      "propertyId" in body && typeof body.propertyId === "string"
        ? body.propertyId
        : "";

    const status =
      "status" in body && typeof body.status === "string"
        ? body.status
        : "";

    const remarks =
      "remarks" in body && typeof body.remarks === "string"
        ? body.remarks.trim()
        : "";

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(propertyId)) {
      return jsonResponse(
        { success: false, message: "Invalid property ID." },
        400,
      );
    }

    if (status !== "Approved" && status !== "Rejected") {
      return jsonResponse(
        { success: false, message: "Invalid approval status." },
        400,
      );
    }

    if (remarks.length > 1000) {
      return jsonResponse(
        { success: false, message: "Remarks must not exceed 1000 characters." },
        400,
      );
    }

    if (status === "Rejected" && !remarks) {
      return jsonResponse(
        { success: false, message: "Remarks are required when rejecting a property." },
        400,
      );
    }

    const supabase = createAdminClient();

    const { data: admin, error: adminError } = await supabase
      .from("admin_accounts")
      .select("admin_id, username")
      .eq("admin_id", session.adminId)
      .eq("username", session.username)
      .maybeSingle();

    if (adminError) {
      console.error("Admin session verification failed:", adminError);

      return jsonResponse(
        { success: false, message: "Unable to verify administrator access." },
        500,
      );
    }

    if (!admin) {
      return jsonResponse(
        { success: false, message: "Administrator account not found." },
        403,
      );
    }

    const { data, error } = await supabase.rpc("admin_review_property", {
      p_property_id: propertyId,
      p_admin_username: admin.username,
      p_new_status: status,
      p_remarks: remarks || null,
    });

    if (error) {
      console.error("Property review failed:", error);

      if (
        error.message.includes("Property not found") ||
        error.message.includes("no longer pending")
      ) {
        return jsonResponse(
          { success: false, message: error.message },
          409,
        );
      }

      if (
        error.message.includes("Remarks are required") ||
        error.message.includes("Remarks must not exceed")
      ) {
        return jsonResponse(
          { success: false, message: error.message },
          400,
        );
      }

      return jsonResponse(
        { success: false, message: "Unable to update property approval status." },
        500,
      );
    }

    return jsonResponse({
      success: true,
      message:
        status === "Approved"
          ? "Property approved successfully."
          : "Property rejected successfully.",
      data,
    });
  } catch (error) {
    console.error("Property approval API error:", error);

    return jsonResponse(
      { success: false, message: "An unexpected error occurred. Please try again." },
      500,
    );
  }
}
