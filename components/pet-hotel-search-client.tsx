"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, ChevronDown, MapPin, PawPrint, Search, SlidersHorizontal, Star } from "lucide-react";
import { PetStayLocationSearch, type LocationSelection } from "@/components/petstay-location-search";
import { thaiProvinces } from "@/lib/thai-provinces";
import type { HotelSearchCriteria, PetHotel } from "@/lib/pet-hotels";

type Props = { criteria: HotelSearchCriteria; hotels: PetHotel[]; error: string | null };

const roomOptions = ["Standard", "Private", "VIP"];
const petOptions = ["Dog", "Cat"] as const;
const serviceOptions = ["Grooming", "Pet Walking", "Pet Camera", "Daily Updates"];
const facilityOptions = ["Air Conditioning", "Indoor Play Area", "Outdoor Play Area", "Separate Pet Areas"];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function getImageUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  const storageMatch = path.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (storageMatch && supabaseUrl) return `${supabaseUrl}/storage/v1/object/public/${storageMatch[1]}/${storageMatch[2]}`;
  const bucket = process.env.NEXT_PUBLIC_SUPABASE_PROPERTY_IMAGES_BUCKET;
  if (bucket && supabaseUrl) return `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${path.split("/").map(encodeURIComponent).join("/")}`;
  return null;
}

function CheckList({ title, options, selected, onToggle }: { title: string; options: readonly string[]; selected: string[]; onToggle: (value: string) => void }) {
  return <fieldset className="border-t border-[#ded8d2] pt-4 first:border-0 first:pt-0"><legend className="mb-2 text-[16px] font-semibold">{title}</legend><div className="space-y-1.5">{options.map((option) => <label key={option} className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#63463F]"><input type="checkbox" checked={selected.includes(option)} onChange={() => onToggle(option)} className="h-4 w-4 accent-[#C8877F]" />{option}</label>)}</div></fieldset>;
}

function FilterPanel({ selectedPets, setSelectedPets, price, setPrice, roomTypes, setRoomTypes, services, setServices, facilities, setFacilities, clear }: {
  selectedPets: string[]; setSelectedPets: (value: string[]) => void;
  price: [number, number]; setPrice: (value: [number, number]) => void;
  roomTypes: string[]; setRoomTypes: (value: string[]) => void;
  services: string[]; setServices: (value: string[]) => void;
  facilities: string[]; setFacilities: (value: string[]) => void;
  clear: () => void;
}) {
  const toggle = (value: string, list: string[], update: (value: string[]) => void) => update(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  return <div className="rounded-[24px] bg-[#F8F6F0] p-5 sm:p-6">
    <div className="mb-4 flex items-center justify-between"><h2 className="text-[20px] font-semibold">Filters</h2><button type="button" onClick={clear} className="text-xs font-semibold text-[#a46e65] underline underline-offset-2">Clear all</button></div>
    <div className="space-y-4">
      <CheckList title="Pet Type" options={petOptions} selected={selectedPets} onToggle={(value) => toggle(value, selectedPets, setSelectedPets)} />
      <fieldset className="border-t border-[#ded8d2] pt-4"><legend className="mb-2 text-[16px] font-semibold">Price Range (฿ / night)</legend><div className="flex gap-2"><label className="sr-only" htmlFor="min-price">Minimum price</label><input id="min-price" type="number" min="0" value={price[0] || ""} placeholder="Min" onChange={(event) => setPrice([Number(event.target.value), price[1]])} className="w-1/2 rounded-lg border border-[#ded8d2] bg-white px-3 py-2 text-sm outline-none focus:border-[#C8877F]" /><label className="sr-only" htmlFor="max-price">Maximum price</label><input id="max-price" type="number" min="0" value={price[1] || ""} placeholder="Max" onChange={(event) => setPrice([price[0], Number(event.target.value)])} className="w-1/2 rounded-lg border border-[#ded8d2] bg-white px-3 py-2 text-sm outline-none focus:border-[#C8877F]" /></div></fieldset>
      <CheckList title="Room Type" options={roomOptions} selected={roomTypes} onToggle={(value) => toggle(value, roomTypes, setRoomTypes)} />
      <CheckList title="Services" options={serviceOptions} selected={services} onToggle={(value) => toggle(value, services, setServices)} />
      <CheckList title="Facilities" options={facilityOptions} selected={facilities} onToggle={(value) => toggle(value, facilities, setFacilities)} />
    </div>
  </div>;
}

export function PetHotelSearchClient({ criteria, hotels, error }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const initialProvince = thaiProvinces.find((item) => item.english.toLowerCase() === criteria.province.toLowerCase()) ?? null;
  const [location, setLocation] = useState<LocationSelection>({
    label: criteria.locationMode === "province" ? (initialProvince?.thai ?? criteria.location) : criteria.location,
    mode: (criteria.locationMode === "nearby" || criteria.locationMode === "pin") ? criteria.locationMode : "province",
    province: initialProvince,
    coordinates: criteria.latitude !== null && criteria.longitude !== null ? { lat: criteria.latitude, lng: criteria.longitude } : null,
  });
  const [dropoff, setDropoff] = useState(criteria.dropoff);
  const [pickup, setPickup] = useState(criteria.pickup);
  const [today, setToday] = useState("");
  const [pet, setPet] = useState(criteria.pet === "cat" ? "Cat" : "Dog");
  const [count, setCount] = useState(criteria.count);
  const [selectedPets, setSelectedPets] = useState<string[]>([pet]);
  const [price, setPrice] = useState<[number, number]>([0, 0]);
  const [roomTypes, setRoomTypes] = useState<string[]>([]);
  const [services, setServices] = useState<string[]>([]);
  const [facilities, setFacilities] = useState<string[]>([]);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const date = new Date();
    setToday(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`);
  }, []);

  const filteredHotels = useMemo(() => hotels.filter((hotel) => {
    if (selectedPets.length && !selectedPets.some((value) => hotel.petTypes.includes(value as "Dog" | "Cat"))) return false;
    const matchingOffers = hotel.roomOffers.filter((offer) => !roomTypes.length || roomTypes.some((type) => normalize(type) === normalize(offer.type ?? "")));
    if (roomTypes.length && matchingOffers.length === 0) return false;
    if ((price[0] > 0 || price[1] > 0) && !matchingOffers.some((offer) => offer.price >= (price[0] || 0) && offer.price <= (price[1] || Number.POSITIVE_INFINITY))) return false;
    const amenityNames = hotel.amenities.map(normalize);
    if (services.some((service) => !amenityNames.some((name) => name.includes(normalize(service))))) return false;
    if (facilities.some((facility) => !amenityNames.some((name) => name.includes(normalize(facility))))) return false;
    return true;
  }), [hotels, selectedPets, price, roomTypes, services, facilities]);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (location.mode === "province" && !location.province) return setFormError("Choose a province from the location suggestions.");
    if (location.mode !== "province" && !location.coordinates) return setFormError("Choose a location or use your current location.");
    if (!dropoff || !pickup) return setFormError("Choose your drop-off and pick-up dates.");
    if (pickup <= dropoff) return setFormError("Pick-up must be after drop-off.");
    const params = new URLSearchParams({
      location: location.label,
      locationMode: location.mode,
      dropoff,
      pickup,
      pet: pet.toLowerCase(),
      count: String(count),
    });
    if (location.province) params.set("province", location.province.english);
    if (location.coordinates) {
      params.set("lat", String(location.coordinates.lat));
      params.set("lng", String(location.coordinates.lng));
    }
    setFormError("");
    startTransition(() => router.push(`/search?${params.toString()}`));
  };

  const clearFilters = () => {
    setSelectedPets([]); setPrice([0, 0]); setRoomTypes([]); setServices([]); setFacilities([]);
  };

  const filterPanel = <FilterPanel selectedPets={selectedPets} setSelectedPets={setSelectedPets} price={price} setPrice={setPrice} roomTypes={roomTypes} setRoomTypes={setRoomTypes} services={services} setServices={setServices} facilities={facilities} setFacilities={setFacilities} clear={clearFilters} />;

  return <>
    <section className="rounded-[28px] bg-[#F8F6F0] p-4 sm:p-6 lg:p-8">
      <form onSubmit={submitSearch} className="rounded-[24px] bg-white p-5 shadow-[0_8px_24px_rgba(82,58,48,.04)] sm:p-8" noValidate>
        <h1 className="mb-4 text-[15px] font-semibold">Find a Pet Boarding Hotel</h1>
        <div className="space-y-3.5">
          <PetStayLocationSearch value={location} onChange={(value) => { setLocation(value); setFormError(""); }} />
          <div className="grid gap-3 sm:grid-cols-2"><label className="search-field block"><span className="field-label"><CalendarDays size={15} /> Drop-off Date</span><input type="date" value={dropoff} min={today} onChange={(event) => { setDropoff(event.target.value); if (pickup && event.target.value >= pickup) setPickup(""); }} aria-label="Drop-off date" /></label><label className="search-field block"><span className="field-label"><CalendarDays size={15} /> Pick-up Date</span><input type="date" value={pickup} min={dropoff || today} onChange={(event) => setPickup(event.target.value)} aria-label="Pick-up date" /></label></div>
          <div className="flex min-h-[64px] items-center gap-3 rounded-xl border border-[#ded8d2] px-4 py-3"><PawPrint size={18} className="text-[#9f766d]" /><label className="min-w-0 flex-1"><span className="field-label mb-1">Your Pets</span><span className="relative block pr-5"><select aria-label="Pet type" value={pet} onChange={(event) => { setPet(event.target.value); setSelectedPets([event.target.value]); }} className="w-full appearance-none bg-transparent text-sm outline-none"><option>Dog</option><option>Cat</option></select><ChevronDown aria-hidden="true" size={15} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2" /></span></label><div className="flex items-center gap-3 rounded-full bg-[#F8F6F0] px-2 py-1"><button type="button" aria-label="Remove one pet" onClick={() => setCount((value) => Math.max(1, value - 1))} className="h-7 w-7 rounded-full bg-white">−</button><span className="min-w-4 text-center text-sm">{count}</span><button type="button" aria-label="Add one pet" onClick={() => setCount((value) => Math.min(10, value + 1))} className="h-7 w-7 rounded-full bg-white">+</button></div></div>
          {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
          <button type="submit" disabled={pending} className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8877F] px-5 font-semibold text-white transition hover:bg-[#b8746c] disabled:opacity-60"><Search size={18} />{pending ? "Searching…" : "Find Pet Hotels"}</button>
        </div>
      </form>
    </section>

    <section className="mt-5 grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
      <aside className="hidden lg:block">{filterPanel}</aside>
      <details className="rounded-2xl bg-[#F8F6F0] p-4 lg:hidden"><summary className="flex cursor-pointer list-none items-center justify-between font-semibold"><span className="inline-flex items-center gap-2"><SlidersHorizontal size={18} /> Filters</span><ChevronDown size={18} /></summary><div className="pt-5">{filterPanel}</div></details>
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-[26px] font-semibold tracking-tight sm:text-[30px]">Search Results</h2><p className="mt-1 text-sm text-[#81746f]" aria-live="polite">{filteredHotels.length} pet {filteredHotels.length === 1 ? "hotel" : "hotels"} found</p></div>{criteria.locationMode !== "province" && <p className="inline-flex items-center gap-1 text-xs text-[#81746f]"><MapPin size={14} />Sorted by distance</p>}</div>
        {error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-800"><h3 className="font-semibold">We couldn’t load pet hotels</h3><p className="mt-2 break-words">{error}</p></div> : filteredHotels.length === 0 ? <div className="rounded-2xl border border-[#e9e0da] bg-white p-8 text-center sm:p-12"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#F8F1ED] text-[#a46e65]"><PawPrint size={22} /></div><h3 className="mt-4 text-xl font-semibold">No matching pet hotels found</h3><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#81746f]">Try different dates, a nearby province, or clear some filters. Listings are shown only when the database confirms a matching pet policy and available room inventory.</p><button type="button" onClick={clearFilters} className="mt-5 rounded-xl border border-[#d9c3bc] px-4 py-2 text-sm font-semibold text-[#79594f] hover:bg-[#F8F1ED]">Clear filters</button></div> : <div className="space-y-5">{filteredHotels.map((hotel) => {
          const imageUrl = hotel.images.map(getImageUrl).find((url): url is string => Boolean(url));
          const displayedOffers = hotel.roomOffers.filter((offer) => (!roomTypes.length || roomTypes.some((type) => normalize(type) === normalize(offer.type ?? "")))
            && offer.price >= (price[0] || 0) && offer.price <= (price[1] || Number.POSITIVE_INFINITY));
          const displayedPrice = displayedOffers.length ? Math.min(...displayedOffers.map((offer) => offer.price)) : hotel.minPrice;
          return <article key={hotel.id} className="overflow-hidden rounded-[22px] border border-[#dedbd7] bg-white shadow-[0_4px_12px_rgba(45,35,30,.06)] transition hover:shadow-[0_10px_26px_rgba(45,35,30,.12)] sm:p-4">
            <Link href={`/hotels/${hotel.id}`} className="grid sm:grid-cols-[minmax(220px,38%)_minmax(0,1fr)] sm:gap-5">
              <div role={imageUrl ? "img" : undefined} aria-label={imageUrl ? `${hotel.name} accommodation` : undefined} style={imageUrl ? { backgroundImage: `url("${imageUrl}")` } : undefined} className={`relative aspect-[1.65/1] overflow-hidden bg-[#eee9e3] bg-cover bg-center sm:aspect-[1.15/1] sm:rounded-[18px]`}>{!imageUrl && <div className="grid h-full place-items-center px-6 text-center text-sm text-[#8c7c74]"><PawPrint size={28} className="mb-2" />Hotel photo not available</div>}</div>
              <div className="flex min-w-0 flex-col p-5 sm:py-2 sm:pr-2"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-[22px] font-semibold leading-tight sm:text-[25px]">{hotel.name}</h3><p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#88766e]"><MapPin size={15} />{[hotel.district, hotel.province].filter(Boolean).join(", ")}</p></div>{hotel.availableRooms === null ? <span className="inline-flex shrink-0 items-center rounded-full bg-[#f5f0ec] px-3 py-1 text-xs text-[#79685f]">Choose dates to check availability</span> : <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#e8f6ed] px-3 py-1 text-xs font-medium text-[#31834a]"><Check size={14} />{hotel.availableRooms} {hotel.availableRooms === 1 ? "room" : "rooms"} available</span>}</div>
                <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#736761]">{hotel.description || hotel.address}</p>
                <p className="mt-3 text-sm text-[#736761]">Accepts {hotel.petTypes.join(" & ")}{hotel.roomTypes.length > 0 ? ` · ${hotel.roomTypes.join(", ")}` : ""}</p>
                {hotel.amenities.length > 0 && <p className="mt-2 line-clamp-1 text-xs text-[#88766e]">{hotel.amenities.join(" · ")}</p>}
                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5"><div>{hotel.rating !== null && <div className="mb-1 flex items-center gap-1.5 text-sm"><Star size={15} fill="#F5AD25" stroke="#F5AD25" /><strong>{hotel.rating.toFixed(1)}</strong><span className="text-xs text-[#88766e]">({hotel.reviewCount} {hotel.reviewCount === 1 ? "review" : "reviews"})</span></div>}<p className="text-sm text-[#88766e]">From <strong className="text-[19px] text-[#63463F]">฿{displayedPrice?.toLocaleString("en-US")}</strong> / night</p></div><span className="inline-flex items-center gap-1 text-sm font-semibold text-[#a46e65]">View Details <ChevronDown size={16} className="-rotate-90" /></span></div>
              </div>
            </Link>
          </article>;
        })}</div>}
      </div>
    </section>
  </>;
}
