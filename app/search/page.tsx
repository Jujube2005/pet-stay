import Link from "next/link";
import { ArrowLeft, MapPin, PawPrint, ShieldCheck, Star } from "lucide-react";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function SearchPage({ searchParams }: SearchPageProps) {
  return <Suspense fallback={<SearchFallback />}><SearchResults searchParams={searchParams} /></Suspense>;
}

function SearchFallback() {
  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#63463F]">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[5.7%]"><SiteHeader /></div>
      <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8"><div className="rounded-3xl bg-white p-10">Loading stays…</div></div>
      <SiteFooter />
    </main>
  );
}

async function SearchResults({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const get = (key: string, fallback: string) => typeof params[key] === "string" ? params[key] as string : fallback;
  const location = get("location", "Thailand");
  const locationMode = get("locationMode", "province");
  const province = get("province", "");
  const latitude = get("lat", "");
  const longitude = get("lng", "");
  const dropoff = get("dropoff", "");
  const pickup = get("pickup", "");
  const pet = get("pet", "dog");
  const count = get("count", "1");

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#63463F]">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[5.7%]"><SiteHeader /></div>
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-16">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#87625b] transition hover:text-[#C8877F]"><ArrowLeft size={17} /> Back to PetStay</Link>
        <div className="mt-10 rounded-3xl bg-white p-6 shadow-sm sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F8F1ED] px-3 py-1.5 text-xs font-semibold text-[#9A655D]"><PawPrint size={14} /> Your search</span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{locationMode === "nearby" ? "Pet hotels near you" : locationMode === "pin" ? "Pet hotels near your map pin" : `Pet stays near ${location}`}</h1>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#766b66]"><span className="inline-flex items-center gap-2"><MapPin size={15} />{locationMode === "nearby" ? "Current location" : locationMode === "pin" ? "Pinned map location" : province ? `${location} · ${province}` : location}</span>{dropoff && pickup && <span>{dropoff} – {pickup}</span>}<span className="inline-flex items-center gap-2"><PawPrint size={15} />{count} {pet}{Number(count) > 1 ? "s" : ""}</span>{latitude && longitude && <span>Near {Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)}</span>}</div>
          <div className="mt-8 rounded-2xl border border-[#eee7e1] bg-[#FCFBF8] p-6 sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F0DFDA] text-[#A66A61]"><ShieldCheck size={23} /></div>
            <h2 className="mt-4 text-xl font-semibold">Your search is ready</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#766b66]">We’re preparing trusted pet hotel options for your dates. Hotel listings will appear here as they become available.</p>
            <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium"><Star size={16} fill="#F5AD25" stroke="#F5AD25" /> Trusted stays, chosen with care</div>
          </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
