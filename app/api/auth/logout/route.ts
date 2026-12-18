
import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth/session";


export async function POST() {
  try {
    await destroySession();

    return NextResponse.json({
      message: "Logout successful.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to log out. Please try again." },
      { status: 500 },
    );
  }
}
