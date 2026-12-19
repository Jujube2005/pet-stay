
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasEnvVars } from "../utils";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;

  // Admin uses its own signed session cookie.
  // Do not apply Supabase authentication to Admin routes.
  const isAdminRoute =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/");

  if (isAdminRoute) {
    return supabaseResponse;
  }

  // Keep the existing Supabase authentication behavior.
  if (!hasEnvVars) return supabaseResponse;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );

          supabaseResponse = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;
  const accountType =
    user?.app_metadata?.account_type === "owner" ? "owner" : "customer";

  if (
    pathname !== "/" &&
    pathname !== "/starter" &&
    !user &&
    pathname !== "/api/auth/register" &&
    !pathname.startsWith("/login") &&
    !pathname.startsWith("/auth")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    if (pathname === "/owner/dashboard") {
      url.searchParams.set("accountType", "owner");
    }
    return NextResponse.redirect(url);
  }

  if (
    user &&
    pathname === "/protected" &&
    accountType !== "customer"
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/owner/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (
    user &&
    pathname === "/owner/dashboard" &&
    accountType !== "owner"
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/protected";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
