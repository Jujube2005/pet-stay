
import { NextResponse, type NextRequest } from "next/server";

export function proxy(_request: NextRequest) {
  // Customer / Property Owner ใช้ Custom Session
  // ตรวจสอบ Session จริงใน Server Component และ API
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static
     * - _next/image
     * - favicon.ico
     * - image files
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
