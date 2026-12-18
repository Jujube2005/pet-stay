import { createClient } from "@/lib/supabase/server";

type BookingRow = {
  check_in: string;
  check_out: string;
  room_count: number;
  booking_status: string;
};

type RoomRow = {
  room_id: string;
  room_name: string;
  room_type: string | null;
  description?: string | null;
  capacity: number;
  room_quantity: number;
  price_per_night: number;
  status: string;
  bookings: BookingRow[];
};

type PetPolicyRow = {
  allow_dogs: boolean;
  allow_cats: boolean;
  max_pets_per_booking: number;
  pet_fee_per_night: number;
  pet_weight_limit: number | null;
  policy_description: string | null;
};

type PropertyRow = {
  property_id: string;
  property_name: string;
  description: string | null;
  address: string;
  province: string;
  district: string | null;
  latitude: number | null;
  longitude: number | null;
  property_images: { storage_path: string; display_order: number }[];
  pet_policies: PetPolicyRow | null;
  property_amenities: { amenities: { amenity_name: string } | null }[];
  rooms: RoomRow[];
  reviews: { rating: number }[];
};

export type PetHotel = {
  id: string;
  name: string;
  description: string | null;
  address: string;
  province: string;
  district: string | null;
  latitude: number | null;
  longitude: number | null;
  images: string[];
  petTypes: ("Dog" | "Cat")[];
  maxPetsPerBooking: number;
  petFeePerNight: number;
  petWeightLimit: number | null;
  amenities: string[];
  roomTypes: string[];
  roomOffers: { type: string | null; price: number }[];
  minPrice: number | null;
  availableRooms: number | null;
  rating: number | null;
  reviewCount: number;
};

export type HotelSearchCriteria = {
  location: string;
  province: string;
  locationMode: string;
  latitude: number | null;
  longitude: number | null;
  dropoff: string;
  pickup: string;
  pet: "dog" | "cat";
  count: number;
};

type HotelSearchResult = { hotels: PetHotel[]; error: string | null };

function isValidDateRange(checkIn: string, checkOut: string) {
  const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
    && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  return validDate(checkIn)
    && validDate(checkOut)
    && checkOut > checkIn;
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().trim();
}

export function isHotelAvailable(room: RoomRow, criteria: HotelSearchCriteria) {
  if (room.status !== "Active") return false;
  const roomsNeeded = Math.ceil(criteria.count / room.capacity);
  if (!isValidDateRange(criteria.dropoff, criteria.pickup)) return false;
  const bookedRooms = room.bookings
    .filter((booking) => ["Pending", "Confirmed"].includes(booking.booking_status)
      && booking.check_in < criteria.pickup
      && booking.check_out > criteria.dropoff)
    .reduce((total, booking) => total + booking.room_count, 0);
  return room.room_quantity - bookedRooms >= roomsNeeded;
}

function roomsRemaining(room: RoomRow, criteria: HotelSearchCriteria) {
  const bookedRooms = room.bookings
    .filter((booking) => ["Pending", "Confirmed"].includes(booking.booking_status)
      && booking.check_in < criteria.pickup && booking.check_out > criteria.dropoff)
    .reduce((total, booking) => total + booking.room_count, 0);
  return Math.max(0, room.room_quantity - bookedRooms);
}

export async function searchPetHotels(criteria: HotelSearchCriteria): Promise<HotelSearchResult> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return { hotels: [], error: "Supabase is not configured. Add the project URL and publishable key to the environment." };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("properties")
      .select(`
        property_id, property_name, description, address, province, district, latitude, longitude,
        property_images(storage_path, display_order),
        pet_policies(allow_dogs, allow_cats, max_pets_per_booking, pet_fee_per_night, pet_weight_limit, policy_description),
        property_amenities(amenities(amenity_name)),
        rooms(room_id, room_name, room_type, capacity, room_quantity, price_per_night, status,
          bookings(check_in, check_out, room_count, booking_status)),
        reviews(rating)
      `)
      .eq("approval_status", "Approved");

    if (error) return { hotels: [], error: `Could not load pet hotels: ${error.message}` };

    const rows = (data ?? []) as unknown as PropertyRow[];
    const hotels = rows.flatMap((row) => {
      const policy = row.pet_policies;
      if (!policy || (criteria.pet === "dog" ? !policy.allow_dogs : !policy.allow_cats)) return [];
      if (criteria.count > policy.max_pets_per_booking) return [];

      if (criteria.locationMode === "province" && criteria.province) {
        const normalizedQuery = normalize(criteria.province);
        const propertyLocation = normalize(`${row.province} ${row.district ?? ""} ${row.address}`);
        const thaiProvince = normalize(criteria.location);
        if (!propertyLocation.includes(normalizedQuery) && !propertyLocation.includes(thaiProvince)) return [];
      }

      const hasDates = isValidDateRange(criteria.dropoff, criteria.pickup);
      const matchingRooms = (row.rooms ?? []).filter((room) => room.status === "Active"
        && (hasDates ? isHotelAvailable(room, criteria) : room.capacity * room.room_quantity >= criteria.count));
      if (!matchingRooms.length) return [];

      const amenities = (row.property_amenities ?? [])
        .map((item) => item.amenities?.amenity_name)
        .filter((name): name is string => Boolean(name));
      const reviews = row.reviews ?? [];
      const roomTypes = [...new Set(matchingRooms.map((room) => room.room_type).filter((type): type is string => Boolean(type)))];

      return [{
        id: row.property_id,
        name: row.property_name,
        description: row.description,
        address: row.address,
        province: row.province,
        district: row.district,
        latitude: row.latitude,
        longitude: row.longitude,
        // The provided schema stores an object path but does not identify its Storage bucket.
        images: (row.property_images ?? []).sort((a, b) => a.display_order - b.display_order)
          .map((image) => image.storage_path).filter(Boolean),
        petTypes: [ ...(policy.allow_dogs ? ["Dog" as const] : []), ...(policy.allow_cats ? ["Cat" as const] : []) ],
        maxPetsPerBooking: policy.max_pets_per_booking,
        petFeePerNight: Number(policy.pet_fee_per_night),
        petWeightLimit: policy.pet_weight_limit === null ? null : Number(policy.pet_weight_limit),
        amenities,
        roomTypes,
        roomOffers: matchingRooms.map((room) => ({ type: room.room_type, price: Number(room.price_per_night) })),
        minPrice: Math.min(...matchingRooms.map((room) => Number(room.price_per_night))),
        availableRooms: hasDates ? matchingRooms.reduce((total, room) => total + roomsRemaining(room, criteria), 0) : null,
        rating: reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null,
        reviewCount: reviews.length,
      } satisfies PetHotel];
    });

    if (criteria.locationMode !== "province" && criteria.latitude !== null && criteria.longitude !== null) {
      hotels.sort((a, b) => distanceKm(criteria.latitude!, criteria.longitude!, a.latitude, a.longitude)
        - distanceKm(criteria.latitude!, criteria.longitude!, b.latitude, b.longitude));
    }
    return { hotels, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error while searching pet hotels.";
    return { hotels: [], error: message };
  }
}

export type PetHotelDetails = {
  id: string;
  name: string;
  description: string | null;
  address: string;
  province: string;
  district: string | null;
  images: string[];
  petTypes: string[];
  policyDescription: string | null;
  maxPetsPerBooking: number | null;
  petFeePerNight: number | null;
  amenities: string[];
  rooms: { id: string; name: string; type: string | null; description: string | null; capacity: number; roomQuantity: number; price: number }[];
  rating: number | null;
  reviewCount: number;
};

export async function getPetHotelDetails(id: string): Promise<{ hotel: PetHotelDetails | null; error: string | null }> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return { hotel: null, error: "Supabase is not configured." };
  }
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("properties").select(`
      property_id, property_name, description, address, province, district, approval_status,
      property_images(storage_path, display_order),
      pet_policies(allow_dogs, allow_cats, max_pets_per_booking, pet_fee_per_night, policy_description),
      property_amenities(amenities(amenity_name)),
      rooms(room_id, room_name, room_type, description, capacity, room_quantity, price_per_night, status),
      reviews(rating)
    `).eq("property_id", id).eq("approval_status", "Approved").maybeSingle();
    if (error) return { hotel: null, error: error.message };
    if (!data) return { hotel: null, error: null };
    const row = data as unknown as PropertyRow & {
      approval_status: string;
      rooms: (RoomRow & { description: string | null })[];
    };
    const policy = row.pet_policies;
    const reviews = row.reviews ?? [];
    return { hotel: {
      id: row.property_id,
      name: row.property_name,
      description: row.description,
      address: row.address,
      province: row.province,
      district: row.district,
      images: (row.property_images ?? []).sort((a, b) => a.display_order - b.display_order).map((image) => image.storage_path).filter(Boolean),
      petTypes: [ ...(policy?.allow_dogs ? ["Dog"] : []), ...(policy?.allow_cats ? ["Cat"] : []) ],
      policyDescription: policy?.policy_description ?? null,
      maxPetsPerBooking: policy?.max_pets_per_booking ?? null,
      petFeePerNight: policy ? Number(policy.pet_fee_per_night) : null,
      amenities: (row.property_amenities ?? []).map((item) => item.amenities?.amenity_name).filter((name): name is string => Boolean(name)),
      rooms: (row.rooms ?? []).filter((room) => room.status === "Active").map((room) => ({
        id: room.room_id, name: room.room_name, type: room.room_type, description: room.description ?? null,
        capacity: room.capacity, roomQuantity: room.room_quantity, price: Number(room.price_per_night),
      })),
      rating: reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null,
      reviewCount: reviews.length,
    }, error: null };
  } catch (error) {
    return { hotel: null, error: error instanceof Error ? error.message : "Unexpected error loading this pet hotel." };
  }
}

function distanceKm(lat1: number, lng1: number, lat2: number | null, lng2: number | null) {
  if (lat2 === null || lng2 === null) return Number.POSITIVE_INFINITY;
  const radians = (degree: number) => degree * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLng = radians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
