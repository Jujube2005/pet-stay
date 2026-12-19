import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AddHotelForm } from "@/components/owner/add-hotel-form";
import { DashboardHeader } from "@/components/owner/dashboard-header";
import { OwnerSidebar } from "@/components/owner/owner-sidebar";
import { getAuthenticatedOwnerName } from "@/lib/owner-dashboard";

export const metadata = { title: "Add New Hotel | PetStay" };

export default async function AddOwnerHotelPage() {
  const ownerName = await getAuthenticatedOwnerName();

  return (
    <main className="min-h-screen bg-[#f8f6f0] text-[#63463f]">
      <DashboardHeader ownerName={ownerName} />
      <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-[1600px] flex-col lg:flex-row">
        <OwnerSidebar ownerName={ownerName} activeItem="hotels" />
        <div className="min-w-0 flex-1 px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-10">
          <section className="mx-auto max-w-[880px]">
            <Link href="/owner/hotels" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[#87625b] hover:text-[#bd796f]">
              <ArrowLeft size={17} aria-hidden="true" /> Back to My Pet Hotels
            </Link>
            <div className="mb-6">
              <h1 className="text-3xl font-semibold tracking-[-1.2px] sm:text-[34px]">Add New Hotel</h1>
              <p className="mt-1 text-sm text-[#806a61] sm:text-base">Add your property details and photos for review.</p>
            </div>
            <AddHotelForm />
          </section>
        </div>
      </div>
    </main>
  );
}
