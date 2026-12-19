
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { HotelApprovalList } from "@/components/admin/hotel-approval-list";

type PendingProperty = {
  property_id: string;
  property_name: string;
  description: string | null;
  address: string;
  province: string;
  district: string | null;
  created_at: string;
  owner: {
    full_name: string;
    phone: string | null;
  } | null;
};

async function DashboardContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!token) {
    redirect("/admin/login");
  }

  const session = verifyAdminSessionToken(token);

  if (!session) {
    redirect("/admin/login");
  }

  const supabase = createAdminClient();

  const { data: admin, error: adminError } = await supabase
    .from("admin_accounts")
    .select("admin_id, username, full_name")
    .eq("admin_id", session.adminId)
    .eq("username", session.username)
    .maybeSingle();

  if (adminError || !admin) {
    redirect("/admin/login");
  }

  const { data, error } = await supabase
    .from("properties")
    .select(`
      property_id,
      property_name,
      description,
      address,
      province,
      district,
      created_at,
      owner:profiles!properties_owner_id_fkey (
        full_name,
        phone
      )
    `)
    .eq("approval_status", "Pending")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Failed to load pending properties:", error);

    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="mb-4 text-2xl font-bold text-gray-900">
            Admin Dashboard
          </h1>

          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            An error occurred while loading the data. Please try again.
          </div>
        </div>
      </main>
    );
  }

  const properties = (data ?? []) as unknown as PendingProperty[];

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Admin Dashboard
            </h1>

            <p className="mt-1 text-sm text-gray-600">
              Welcome, {admin.full_name}
            </p>
          </div>

          <form action="/api/admin/logout" method="POST">
            <button
              type="submit"
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
            >
              Logout
            </button>
          </form>
        </div>

        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Property Approval
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Review and manage property registration requests.
              </p>
            </div>

            <span className="inline-flex w-fit items-center rounded-full bg-yellow-100 px-3 py-1 text-sm font-medium text-yellow-800">
              {properties.length} Pending
            </span>
          </div>

          <HotelApprovalList properties={properties} />
        </section>
      </div>
    </main>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-gray-50 p-6">
          <div className="mx-auto max-w-6xl">
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
