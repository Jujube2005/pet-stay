import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

const PROPERTY_IMAGES_BUCKET = "property-images";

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

type OwnerPropertyImageRow = {
  storage_path: string;
  display_order: number;
};

type OwnerPropertyRoomRow = {
  room_id: string;
  room_name: string;
  room_type: string | null;
  room_quantity: number;
};

type OwnerPropertyRow = {
  property_id: string;
  property_name: string;
  description: string | null;
  address: string;
  province: string;
  district: string | null;
  approval_status: string;
  property_images: OwnerPropertyImageRow[] | null;
  rooms: OwnerPropertyRoomRow[] | null;
};

export type OwnerProperty = {
  id: string;
  name: string;
  description: string | null;
  address: string;
  province: string;
  district: string | null;
  approvalStatus: string;
  coverImage: string | null;
  roomCount: number;
};

export type OwnerPropertiesData = {
  ownerName: string;
  properties: OwnerProperty[];
};

export type OwnerPropertiesResult =
  | { data: OwnerPropertiesData; error: null }
  | { data: null; error: string };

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

async function getAuthenticatedOwner() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    redirect("/auth/login");
  }

  if (authData.user.app_metadata?.account_type !== "Property Owner") {
    redirect("/");
  }

  return { supabase, user: authData.user };
}

export async function getAuthenticatedOwnerName() {
  const { supabase, user } = await getAuthenticatedOwner();
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) console.error("Failed to load Owner profile:", error);
  return data?.full_name?.trim() || "Property Owner";
}

async function getPropertyCoverImage(supabase: Awaited<ReturnType<typeof createClient>>, storagePath: string | null) {
  if (!storagePath) return null;

  let objectPath = storagePath.trim().replace(/^\/+/, "");
  if (/^https?:\/\//i.test(storagePath)) {
    try {
      const storedUrl = new URL(storagePath);
      const match = storedUrl.pathname.match(/\/storage\/v1\/object\/(?:public|sign)\/property-images\/(.+)$/);
      if (!match) return null;
      objectPath = decodeURIComponent(match[1]);
    } catch {
      return null;
    }
  }

  const { data, error } = await supabase.storage.from(PROPERTY_IMAGES_BUCKET).createSignedUrl(objectPath, 60 * 60);
  if (error) {
    console.error("Could not create an Owner-authorized property image URL:", error);
    return null;
  }

  return data.signedUrl;
}

export async function getOwnerProperties(): Promise<OwnerPropertiesResult> {
  const { supabase, user } = await getAuthenticatedOwner();
  const [profileResult, propertiesResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("properties")
      .select(`
        property_id,
        property_name,
        description,
        address,
        province,
        district,
        approval_status,
        property_images(storage_path, display_order),
        rooms(room_id, room_name, room_type, room_quantity)
      `)
      .eq("owner_id", user.id),
  ]);

  if (propertiesResult.error) {
    console.error("Failed to load Owner properties:", propertiesResult.error);
    return {
      data: null,
      error: "We couldn’t load your hotels. Your account may not have permission to read this property data.",
    };
  }

  if (profileResult.error) {
    console.error("Failed to load Owner profile:", profileResult.error);
  }

  const rows = (propertiesResult.data ?? []) as unknown as OwnerPropertyRow[];
  const properties = await Promise.all(rows.map(async (property) => {
    const images = [...(property.property_images ?? [])].sort((a, b) => a.display_order - b.display_order);
    const coverImage = await getPropertyCoverImage(supabase, images[0]?.storage_path ?? null);

    return {
      id: property.property_id,
      name: property.property_name,
      description: property.description,
      address: property.address,
      province: property.province,
      district: property.district,
      approvalStatus: property.approval_status,
      coverImage,
      roomCount: (property.rooms ?? []).reduce((total, room) => total + room.room_quantity, 0),
    } satisfies OwnerProperty;
  }));

  return {
    error: null,
    data: {
      ownerName: profileResult.data?.full_name?.trim() || "Property Owner",
      properties,
    },
  };
}

export async function getOwnerDashboard(): Promise<OwnerDashboardResult> {
  const { supabase, user } = await getAuthenticatedOwner();

  const [profileResult, propertiesResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", user.id)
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
      .eq("owner_id", user.id),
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
