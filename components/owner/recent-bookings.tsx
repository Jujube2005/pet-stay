import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { OwnerDashboardData } from "@/lib/owner-dashboard";

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function RecentBookings({ bookings }: { bookings: OwnerDashboardData["recentBookings"] }) {
  return (
    <Card id="recent-bookings" className="rounded-2xl border-[#eee7e1] bg-white shadow-[0_8px_18px_rgba(64,44,34,.1)]">
      <CardHeader className="flex-row items-start justify-between gap-3 p-5 sm:p-6">
        <div>
          <CardTitle className="text-xl font-medium text-[#63463f]">Recent Bookings</CardTitle>
          <p className="mt-1 text-sm text-[#8b7971]">Latest stays across your properties</p>
        </div>
        <span className="rounded-full bg-[#f5eee8] px-3 py-1 text-xs font-medium text-[#80665b]">{bookings.length} shown</span>
      </CardHeader>
      <CardContent className="px-5 pb-5 sm:px-6">
        {bookings.length ? (
          <ul className="divide-y divide-[#eee7e1]">
            {bookings.map((booking) => (
              <li key={booking.key} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-1">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f3e9e3] text-[#a96f5b]">
                    <CalendarDays size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#63463f]">{booking.propertyName}</p>
                    <p className="mt-1 text-sm text-[#7e6d66]">{formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}</p>
                    <p className="mt-1 text-xs text-[#978780]">{booking.roomCount} {booking.roomCount === 1 ? "room" : "rooms"}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="rounded-full border-0 bg-[#e7eee5] px-3 py-1 text-[#668363]">
                  {booking.status}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-xl bg-[#faf7f4] px-5 py-10 text-center">
            <CalendarDays className="mx-auto text-[#b58b7b]" size={28} aria-hidden="true" />
            <p className="mt-3 font-medium text-[#63463f]">No bookings yet</p>
            <p className="mt-1 text-sm text-[#8b7971]">Bookings for your properties will appear here.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
