import Link from "next/link";
import { Plus, Building2 } from "lucide-react";
import { DashboardHeader } from "@/components/owner/dashboard-header";
import { OwnerSidebar } from "@/components/owner/owner-sidebar";
import { PropertyCard } from "@/components/owner/property-card";
import { CreationSuccessNotice } from "@/components/owner/creation-success-notice";
import { getOwnerProperties } from "@/lib/owner-dashboard";

export const metadata = { title: "My Pet Hotels | PetStay" };

export default async function OwnerHotelsPage() {
  const result = await getOwnerProperties();

  if (!result.data) {
    return (
      <main className="min-h-screen bg-[#f8f6f0] text-[#63463f]">
        <DashboardHeader ownerName="Property Owner" />
        <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-[1600px] flex-col lg:flex-row">
          <OwnerSidebar ownerName="Property Owner" activeItem="hotels" />
          <div className="grid min-h-[60vh] flex-1 place-items-center px-5 py-12">
            <section role="alert" className="w-full max-w-xl rounded-2xl border border-[#eadfd7] bg-white p-7 text-center shadow-sm">
              <Building2 className="mx-auto text-[#b58b7b]" size={32} aria-hidden="true" />
              <h1 className="mt-3 text-xl font-semibold">Hotels unavailable</h1>
              <p className="mt-2 text-sm leading-6 text-[#806e66]">{result.error}</p>
              <Link href="/owner/hotels" className="mt-5 inline-flex rounded-lg bg-[#bd8954] px-4 py-2 text-sm font-semibold text-white">Try again</Link>
            </section>
          </div>
        </div>
      </main>
    );
  }

  const { data } = result;

  return (
    <main className="min-h-screen bg-[#f8f6f0] text-[#63463f]">
      <DashboardHeader ownerName={data.ownerName} />
      <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-[1600px] flex-col lg:flex-row">
        <OwnerSidebar ownerName={data.ownerName} activeItem="hotels" />
        <div className="min-w-0 flex-1 px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-10">
          <section className="mx-auto max-w-[1120px]">
            <div className="mb-8 flex flex-wrap items-start justify-between gap-5 sm:mb-10">
              <div>
                <h1 className="text-3xl font-semibold tracking-[-1.2px] text-[#63463f] sm:text-[34px]">My Pet Hotels</h1>
                <p className="mt-1 text-sm text-[#63463f] sm:text-base">Manage your properties and their status</p>
              </div>
              <Link href="/owner/hotels/new" className="inline-flex min-h-[64px] items-center gap-3 rounded-xl bg-[#789579] px-5 py-4 text-base font-semibold text-white shadow-sm transition hover:bg-[#68886a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#63463f] sm:px-7 sm:text-lg">
                <Plus size={28} strokeWidth={1.8} aria-hidden="true" />
                Add New Hotel
              </Link>
            </div>

            <CreationSuccessNotice />

            {result.data.properties.length ? (
              <div className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-10 lg:gap-x-12">
                {result.data.properties.map((property) => <PropertyCard key={property.id} property={property} />)}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#d9c9be] bg-white/70 px-5 py-14 text-center">
                <Building2 className="mx-auto text-[#b58b7b]" size={36} aria-hidden="true" />
                <h2 className="mt-4 text-lg font-semibold">No properties are visible</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#88766e]">There are no properties visible for this account. If you expected a listing, ask an administrator to verify the Owner read permissions.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
