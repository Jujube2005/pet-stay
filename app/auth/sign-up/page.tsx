import { SignUpForm } from "@/components/Register-form";
import { Suspense } from "react";

export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-[#F8F6F0] p-6 text-[#5B3C31] md:p-10">
      <div className="w-full max-w-sm">
        <Suspense fallback={<div className="h-96" />}>
          <SignUpForm />
        </Suspense>
      </div>
    </div>
  );
}
