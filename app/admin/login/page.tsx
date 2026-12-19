
import { AdminLoginForm } from "@/components/admin/admin-login-form";

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-2xl font-bold text-white">
            P
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            PetStay Admin
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Administrator Login
          </p>
        </div>

        <AdminLoginForm />

        <p className="mt-6 text-center text-xs text-gray-400">
          PetStay Administration System
        </p>
      </div>
    </main>
  );
}
