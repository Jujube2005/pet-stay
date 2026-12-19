import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

type BookingRow = {
  check_in: string;
  check_out: string;
  room_count: number;
  booking_status: string;
};

type RoomRow = {
  room_id: string;
  room_quantity: number;
  bookings: BookingRow[] | null;
};

type PropertyRow = {
  property_id: string;
  property_name: string;
  approval_status: string;
  rooms: RoomRow[] | null;
};

export type OwnerDashboardData = {
  ownerName: string;
  properties: {
    id: string;
    name: string;
    approvalStatus: string;
  }[];
  recentBookings: {
    key: string;
    propertyName: string;
    checkIn: string;
    checkOut: string;
    roomCount: number;
    status: string;
  }[];
  totals: {
    properties: number;
    approvedProperties: number;
    pendingProperties: number;
    rooms: number;
    bookings: number;
    pendingBookings: number;
  };
};

export type OwnerDashboardResult =
  | { data: OwnerDashboardData; error: null }
  | { data: null; error: string };

export async function getOwnerDashboard(): Promise<OwnerDashboardResult> {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    redirect("/auth/login");
  }

  if (authData.user.app_metadata?.account_type !== "Property Owner") {
    redirect("/");
  }

  const [profileResult, propertiesResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", authData.user.id)
      .maybeSingle(),
    supabase
      .from("properties")
      .select(`
        property_id,
        property_name,
        approval_status,
        rooms(
          room_id,
          room_quantity,
          bookings(check_in, check_out, room_count, booking_status)
        )
      `)
      .eq("owner_id", authData.user.id),
  ]);

  if (propertiesResult.error) {
    console.error("Failed to load Owner dashboard properties:", propertiesResult.error);
    return {
      data: null,
      error: "We couldn’t load your properties. Please refresh and try again.",
    };
  }

  if (profileResult.error) {
    console.error("Failed to load Owner profile:", profileResult.error);
  }

  const properties = (propertiesResult.data ?? []) as unknown as PropertyRow[];
  const bookings = properties.flatMap((property) =>
    (property.rooms ?? []).flatMap((room) =>
      (room.bookings ?? []).map((booking, index) => ({
        key: `${property.property_id}-${room.room_id}-${booking.check_in}-${booking.check_out}-${index}`,
        propertyName: property.property_name,
        checkIn: booking.check_in,
        checkOut: booking.check_out,
        roomCount: booking.room_count,
        status: booking.booking_status,
      })),
    ),
  );

  bookings.sort((a, b) => b.checkIn.localeCompare(a.checkIn));

  const approvedProperties = properties.filter((property) => property.approval_status === "Approved").length;
  const pendingProperties = properties.filter((property) => property.approval_status === "Pending").length;

  return {
    error: null,
    data: {
      ownerName: profileResult.data?.full_name?.trim() || "Property Owner",
      properties: properties.map((property) => ({
        id: property.property_id,
        name: property.property_name,
        approvalStatus: property.approval_status,
      })),
      recentBookings: bookings.slice(0, 5),
      totals: {
        properties: properties.length,
        approvedProperties,
        pendingProperties,
        rooms: properties.reduce(
          (total, property) => total + (property.rooms ?? []).reduce((roomTotal, room) => roomTotal + room.room_quantity, 0),
          0,
        ),
        bookings: bookings.length,
        pendingBookings: bookings.filter((booking) => booking.status === "Pending").length,
      },
    },
  };
}
