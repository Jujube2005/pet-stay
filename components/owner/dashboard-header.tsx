import { Bell } from "lucide-react";
import Link from "next/link";

export function DashboardHeader({ ownerName }: { ownerName: string }) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-[#eadfd7] px-5 py-4 sm:px-8 lg:px-10">
      <Link href="/" className="text-[27px] font-bold tracking-[-1.2px] text-[#63463f] sm:text-[32px]">
        PetStay<span className="text-[#c8877f]">.</span>
      </Link>
      <div className="flex items-center gap-3 sm:gap-5">
        <span className="hidden text-sm text-[#806a61] sm:inline">Welcome, {ownerName}</span>
        <button type="button" aria-label="Notifications" className="grid h-10 w-10 place-items-center rounded-full text-[#b66f57] transition hover:bg-[#f1e5dd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#63463f]">
          <Bell size={21} />
        </button>
      </div>
    </header>
  );
}
