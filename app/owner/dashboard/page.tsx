import { Building2, CheckCircle2, DoorOpen, Hourglass, ListChecks, NotebookTabs } from "lucide-react";
import { DashboardHeader } from "@/components/owner/dashboard-header";
import { OwnerSidebar } from "@/components/owner/owner-sidebar";
import { RecentBookings } from "@/components/owner/recent-bookings";
import { StatCard } from "@/components/owner/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { getOwnerDashboard } from "@/lib/owner-dashboard";

export default async function OwnerDashboardPage() {
  const result = await getOwnerDashboard();

  if (!result.data) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f8f6f0] px-5 text-[#63463f]">
        <section role="alert" className="w-full max-w-lg rounded-2xl border border-[#eadfd7] bg-white p-7 text-center shadow-sm">
          <h1 className="text-xl font-semibold">Dashboard unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-[#806e66]">{result.error}</p>
          <Link href="/owner/dashboard" className="mt-5 inline-flex rounded-lg bg-[#bd8954] px-4 py-2 text-sm font-semibold text-white">Try again</Link>
        </section>
      </main>
    );
  }

  const { data } = result;

  return (
    <main className="min-h-screen bg-[#f8f6f0] text-[#63463f]">
      <DashboardHeader ownerName={data.ownerName} />
      <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-[1600px] flex-col lg:flex-row">
        <OwnerSidebar ownerName={data.ownerName} />
        <div className="min-w-0 flex-1 px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-10">
          <section id="overview" className="mx-auto max-w-[1200px]">
            <div className="mb-7 sm:mb-9">
              <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#b27970]">Your business at a glance</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-[-1.2px] text-[#63463f] sm:text-[38px]">Owner Dashboard</h1>
              <p className="mt-1 text-sm text-[#806a61] sm:text-base">Here’s an overview of your PetStay properties.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Dashboard summary">
              <StatCard label="Total Properties" value={data.totals.properties} detail="Properties you own" icon={Building2} tone="green" />
              <StatCard label="Approved Properties" value={data.totals.approvedProperties} detail="Approved for guests" icon={CheckCircle2} tone="sage" />
              <StatCard label="Pending Properties" value={data.totals.pendingProperties} detail="Awaiting review" icon={Hourglass} tone="rose" />
              <StatCard label="Total Rooms" value={data.totals.rooms} detail="Room units across properties" icon={DoorOpen} tone="lavender" />
              <StatCard label="Total Bookings" value={data.totals.bookings} detail="Bookings for your properties" icon={NotebookTabs} tone="rose" />
              <StatCard label="Pending Bookings" value={data.totals.pendingBookings} detail="Bookings marked pending" icon={ListChecks} tone="green" />
            </div>

            <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1fr_1.15fr] xl:gap-7">
              <Card id="properties" className="rounded-2xl border-[#eee7e1] bg-white shadow-[0_8px_18px_rgba(64,44,34,.1)]">
                <CardHeader className="p-5 sm:p-6">
                  <CardTitle className="text-xl font-medium text-[#63463f]">My Properties</CardTitle>
                  <p className="mt-1 text-sm text-[#8b7971]">Property approval status</p>
                </CardHeader>
                <CardContent className="px-5 pb-5 sm:px-6">
                  {data.properties.length ? (
                    <ul className="divide-y divide-[#eee7e1]">
                      {data.properties.map((property) => (
                        <li key={property.id} className="flex items-center justify-between gap-3 py-4 first:pt-0">
                          <span className="min-w-0 truncate font-medium text-[#63463f]">{property.name}</span>
                          <Badge variant="secondary" className={`shrink-0 rounded-full border-0 px-3 py-1 ${property.approvalStatus === "Approved" ? "bg-[#e7eee5] text-[#668363]" : property.approvalStatus === "Pending" ? "bg-[#f6eddc] text-[#98733f]" : "bg-[#f2e4df] text-[#a15f50]"}`}>
                            {property.approvalStatus}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="rounded-xl bg-[#faf7f4] px-5 py-9 text-center">
                      <Building2 className="mx-auto text-[#b58b7b]" size={28} aria-hidden="true" />
                      <p className="mt-3 font-medium">No properties found</p>
                      <p className="mt-1 text-sm text-[#8b7971]">Properties linked to your owner account will appear here.</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <div id="room-summary" className="space-y-5">
                <RecentBookings bookings={data.recentBookings} />
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export function generateMetadata() {
  return { title: "Owner Dashboard | PetStay" };
}
