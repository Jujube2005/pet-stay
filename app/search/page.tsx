import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PetHotelSearchClient } from "@/components/pet-hotel-search-client";
import { searchPetHotels, type HotelSearchCriteria } from "@/lib/pet-hotels";

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function scalar(value: string | string[] | undefined, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function coordinate(value: string, min: number, max: number) {
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
}

function SearchFallback() {
  return <div className="mx-auto mt-6 max-w-5xl animate-pulse rounded-3xl bg-white p-10 text-[#63463F]">Loading pet hotel search…</div>;
}

async function SearchContent({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const criteria: HotelSearchCriteria = {
    location: scalar(params.location, ""),
    province: scalar(params.province, ""),
    locationMode: scalar(params.locationMode, "province"),
    latitude: coordinate(scalar(params.lat, ""), -90, 90),
    longitude: coordinate(scalar(params.lng, ""), -180, 180),
    dropoff: scalar(params.dropoff, ""),
    pickup: scalar(params.pickup, ""),
    pet: scalar(params.pet, "dog").toLowerCase() === "cat" ? "cat" : "dog",
    count: Math.max(1, Math.min(10, Number.parseInt(scalar(params.count, "1"), 10) || 1)),
  };
  const { hotels, error } = await searchPetHotels(criteria);

  return <PetHotelSearchClient criteria={criteria} hotels={hotels} error={error} />;
}

export default function SearchPage({ searchParams }: SearchPageProps) {
  return <main className="min-h-screen bg-white text-[#63463F]">
    <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[4.2%]"><SiteHeader /></div>
    <div className="mx-auto max-w-[1440px] px-4 pb-12 sm:px-8 sm:pb-16 lg:px-[4.2%]">
      <Suspense fallback={<SearchFallback />}><SearchContent searchParams={searchParams} /></Suspense>
    </div>
    <SiteFooter />
  </main>;
}
