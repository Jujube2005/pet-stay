import Link from "next/link";
import { Building2, CalendarDays, ChartNoAxesColumn, CircleUserRound, DoorOpen, LayoutDashboard, PawPrint } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";

const navigation = [
  { label: "Owner Dashboard", href: "/owner/dashboard", icon: LayoutDashboard, active: true },
  { label: "My Properties", href: "/owner/dashboard#properties", icon: Building2 },
  { label: "Room Management", href: "/owner/dashboard#room-summary", icon: DoorOpen },
  { label: "Reservation Management", href: "/owner/dashboard#recent-bookings", icon: CalendarDays },
  { label: "Pet Care & Policy", href: "/owner/dashboard#properties", icon: PawPrint },
  { label: "Revenue & Report", href: "/owner/dashboard#overview", icon: ChartNoAxesColumn },
  { label: "Owner Profile", href: "/owner/dashboard#owner-profile", icon: CircleUserRound },
];

export function OwnerSidebar({ ownerName }: { ownerName: string }) {
  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-[#eadfd7] bg-[#f8f6f0] px-3 py-3 lg:min-h-[calc(100vh-73px)] lg:w-[250px] lg:border-b-0 lg:border-r lg:px-3 lg:py-7">
      <nav aria-label="Owner navigation" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
        {navigation.map(({ label, href, icon: Icon, active }) => (
          <Link key={label} href={href} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${active ? "bg-[#bd8954] text-white shadow-sm" : "text-[#63463f] hover:bg-[#efe5dc]"}`}>
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <div id="owner-profile" className="mt-5 hidden items-center gap-3 px-3 text-[#63463f] lg:mt-auto lg:flex">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#bd8975] text-sm font-semibold text-white">
          {ownerName.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 truncate text-sm font-medium">{ownerName}</span>
      </div>
      <div className="hidden px-1 pt-5 lg:block">
        <LogoutButton />
      </div>
      <div className="flex justify-end px-3 pt-2 lg:hidden">
        <LogoutButton />
      </div>
    </aside>
  );
}
