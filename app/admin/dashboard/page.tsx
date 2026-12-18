
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";
import { AdminLogoutButton } from "@/components/admin/admin-logout-button";

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-gray-100">
          <p className="text-gray-600">Loading dashboard...</p>
        </main>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}

async function AdminDashboardContent() {
  // อ่าน Cookie จาก Request ปัจจุบัน
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  // ตรวจสอบ Admin Session
  const session = token
    ? verifyAdminSessionToken(token)
    : null;

  // ถ้าไม่มี Session หรือ Session ไม่ถูกต้อง
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between rounded-xl bg-white p-6 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              PetStay Admin
            </h1>

            <p className="mt-2 text-gray-600">
              Welcome to Admin Dashboard
            </p>

            <div className="mt-4 space-y-1 text-sm text-gray-700">
              <p>Username: {session.username}</p>
              <p>Role: {session.role}</p>
            </div>
          </div>

          <AdminLogoutButton />
        </div>
      </div>
    </main>
  );
}
