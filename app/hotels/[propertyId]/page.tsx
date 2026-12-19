import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, MapPin, PawPrint, Star } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getPetHotelDetails } from "@/lib/pet-hotels";

type Props = { params: Promise<{ propertyId: string }> };

function imageUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const embeddedBucket = path.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
  if (supabaseUrl && embeddedBucket) return `${supabaseUrl}/storage/v1/object/public/${embeddedBucket[1]}/${embeddedBucket[2]}`;
  const bucket = process.env.NEXT_PUBLIC_SUPABASE_PROPERTY_IMAGES_BUCKET;
  return supabaseUrl && bucket ? `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${path.split("/").map(encodeURIComponent).join("/")}` : "";
}

export default function PetHotelDetailsPage({ params }: Props) {
  return <main className="min-h-screen bg-[#F8F6F0] text-[#63463F]">
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-[5.7%]"><SiteHeader /></div>
    <Suspense fallback={<div className="mx-auto max-w-5xl animate-pulse px-5 pb-16 pt-8 text-[#63463F] sm:px-8">Loading pet hotel details…</div>}>
      <PetHotelDetails params={params} />
    </Suspense>
    <SiteFooter />
  </main>;
}

async function PetHotelDetails({ params }: Props) {
  const { propertyId } = await params;
  const { hotel, error } = await getPetHotelDetails(propertyId);
  if (!hotel && !error) notFound();

  return <div className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
      <Link href="/search" className="inline-flex items-center gap-2 text-sm font-medium text-[#87625b] hover:text-[#C8877F]"><ArrowLeft size={17} /> Back to search</Link>
      {error ? <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-800">Unable to load this pet hotel: {error}</div> : hotel && <article className="mt-6 overflow-hidden rounded-3xl bg-white shadow-sm">
        {hotel.images.map(imageUrl).find(Boolean) ? <div role="img" aria-label={`${hotel.name} accommodation`} style={{ backgroundImage: `url("${hotel.images.map(imageUrl).find(Boolean)}")` }} className="aspect-[2/1] bg-cover bg-center" /> : <div className="grid aspect-[2/1] place-items-center bg-[#eee9e3] text-sm text-[#8c7c74]"><PawPrint size={30} />Hotel photo not available</div>}
        <div className="p-6 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-semibold sm:text-4xl">{hotel.name}</h1><p className="mt-3 flex items-center gap-2 text-sm text-[#81746f]"><MapPin size={16} />{[hotel.address, hotel.district, hotel.province].filter(Boolean).join(", ")}</p></div>{hotel.rating !== null && <p className="inline-flex items-center gap-2 rounded-full bg-[#F8F6F0] px-4 py-2 text-sm"><Star size={16} fill="#F5AD25" stroke="#F5AD25" /><strong>{hotel.rating.toFixed(1)}</strong><span className="text-[#81746f]">({hotel.reviewCount} reviews)</span></p>}</div>
          {hotel.description && <p className="mt-6 whitespace-pre-line text-[15px] leading-7 text-[#625853]">{hotel.description}</p>}
          <section className="mt-8 border-t border-[#eee7e1] pt-6"><h2 className="text-xl font-semibold">Pet policy</h2><p className="mt-2 text-sm">Accepted pets: {hotel.petTypes.length ? hotel.petTypes.join(" and ") : "Not specified"}</p>{hotel.maxPetsPerBooking !== null && <p className="mt-1 text-sm">Maximum pets per booking: {hotel.maxPetsPerBooking}</p>}{hotel.petFeePerNight !== null && hotel.petFeePerNight > 0 && <p className="mt-1 text-sm">Pet fee: ฿{hotel.petFeePerNight.toLocaleString("en-US")} / pet / night</p>}{hotel.policyDescription && <p className="mt-3 text-sm leading-6 text-[#81746f]">{hotel.policyDescription}</p>}</section>
          {hotel.amenities.length > 0 && <section className="mt-8 border-t border-[#eee7e1] pt-6"><h2 className="text-xl font-semibold">Facilities and services</h2><ul className="mt-3 flex flex-wrap gap-2">{hotel.amenities.map((amenity) => <li key={amenity} className="rounded-full bg-[#F8F6F0] px-3 py-1.5 text-sm">{amenity}</li>)}</ul></section>}
          <section className="mt-8 border-t border-[#eee7e1] pt-6"><h2 className="text-xl font-semibold">Rooms</h2>{hotel.rooms.length ? <div className="mt-4 divide-y divide-[#eee7e1]">{hotel.rooms.map((room) => <article key={room.id} className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0"><div><h3 className="font-semibold">{room.name}{room.type ? ` · ${room.type}` : ""}</h3><p className="mt-1 text-sm text-[#81746f]">Capacity: {room.capacity} pets{room.description ? ` · ${room.description}` : ""}</p></div><p className="text-sm text-[#81746f]">From <strong className="text-lg text-[#63463F]">฿{room.price.toLocaleString("en-US")}</strong> / night</p></article>)}</div> : <p className="mt-3 text-sm text-[#81746f]">No active rooms are listed.</p>}</section>
          <p className="mt-6 rounded-xl bg-[#FCF8F5] p-4 text-sm leading-6 text-[#81746f]">Availability depends on your selected stay dates and is checked in search results against current room bookings.</p>
        </div>
      </article>}
  </div>;
}
