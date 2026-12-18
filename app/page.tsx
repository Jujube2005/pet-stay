"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, ChevronDown, PawPrint, Star, Tag } from "lucide-react";
import { PetStayLocationSearch, type LocationSelection } from "@/components/petstay-location-search";

const PetStayHeroCarousel = dynamic(
  () => import("@/components/petstay-hero-carousel").then((module) => module.PetStayHeroCarousel),
  {
    ssr: false,
    loading: () => <div className="relative h-[210px] overflow-hidden rounded-[28px] bg-[#d9c0a6] sm:h-[300px] lg:h-[348px]"><Image src="/images/petstay-hero2.jpg" alt="A golden retriever resting comfortably on a hotel bed" fill priority sizes="(max-width: 1440px) 100vw, 1440px" className="object-cover object-center" /></div>,
  },
);

const promotions = [
  { title: "A little treat for kittens", detail: "Save 15% on your kitten’s first stay", image: "/images/petstay-promo.jpg", tag: "KITTEN SPECIAL" },
  { title: "A gentler stay for senior dogs", detail: "Enjoy thoughtful care at a softer price", image: "/images/petstay-promo.jpg", tag: "SENIOR PETS" },
];

const reviews = [
  { name: "Somying", place: "Bangkok, Thailand", text: "The accommodation was wonderful. The staff were kind, and my dog had the best time. I could finally enjoy my trip knowing she was in good hands." },
  { name: "Niran", place: "Chiang Mai, Thailand", text: "Booking was easy and the daily photo updates made all the difference. Milo came home happy, relaxed, and already missing his new friends." },
  { name: "Pim & family", place: "Phuket, Thailand", text: "We found a lovely place for both our cats. The team really understood their little routines and took such thoughtful care of them." },
];

const footerGroups = [
  { title: "Help", links: ["Help Center", "FAQs", "Privacy Policy", "Cookie Policy"] },
  { title: "Legal", links: ["Terms of Use", "Digital Services Act (EU)", "Content Guidelines & Reporting", "Modern Slavery Statement"] },
  { title: "Company", links: ["About Us", "Careers", "Press", "Featured Guides"] },
];

export default function Home() {
  const [petType, setPetType] = useState("Dog");
  const [petCount, setPetCount] = useState(1);
  const [dropoff, setDropoff] = useState("");
  const [pickup, setPickup] = useState("");
  const [location, setLocation] = useState<LocationSelection>({ label: "", mode: "province", province: null, coordinates: null });
  const [error, setError] = useState("");
  const [today, setToday] = useState("");

  useEffect(() => {
    const date = new Date();
    setToday(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`);
  }, []);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (location.mode === "province" && !location.province) return setError("Choose a Thai province from the location suggestions.");
    if (location.mode !== "province" && !location.coordinates) return setError("Choose a location or allow access to your current position.");
    if (!dropoff || !pickup) return setError("Choose your drop-off and pick-up dates.");
    if (today && dropoff < today) return setError("Drop-off must be today or later.");
    if (pickup <= dropoff) return setError("Pick-up must be after the drop-off date.");
    const params = new URLSearchParams({ location: location.label, locationMode: location.mode, dropoff, pickup, pet: petType.toLowerCase(), count: String(petCount) });
    if (location.province) params.set("province", location.province.english);
    if (location.coordinates) {
      params.set("lat", String(location.coordinates.lat));
      params.set("lng", String(location.coordinates.lng));
    }
    window.location.assign(`/search?${params.toString()}`);
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#F8F6F0] text-[#63463F]">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[5.7%]">
        <header className="flex h-[88px] items-center justify-between sm:h-[112px]">
          <Link href="/" className="text-[30px] font-bold tracking-[-1.6px] sm:text-[38px]">PetStay<span className="text-[#C8877F]">.</span></Link>
          <nav aria-label="Main navigation" className="flex items-center gap-4 text-[13px] text-[#594b47] sm:gap-8 sm:text-[15px]">
            <Link className="transition-colors hover:text-[#C8877F]" href="/protected">My Bookings</Link>
            <Link className="transition-colors hover:text-[#C8877F]" href="/protected">My Pets</Link>
            <Link className="transition-colors hover:text-[#C8877F]" href="/auth/login">Profile</Link>
          </nav>
        </header>
      </div>
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[5.7%]">
        <PetStayHeroCarousel />

        <section className="pb-12 pt-10 sm:pb-14 sm:pt-14 lg:pt-[54px]">
          <div className="mb-7 sm:mb-10">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-[#B27970]"><PawPrint size={15} /> Care that feels like home</p>
            <h1 className="text-[32px] font-semibold leading-tight tracking-[-1.4px] sm:text-[42px] lg:text-[48px]">A Safe Stay for Your Best Friend.</h1>
            <p className="mt-2 text-[16px] text-[#554c49] sm:text-[18px]">Going somewhere? Leave your beloved pets in caring hands.</p>
          </div>

          <form onSubmit={submitSearch} className="rounded-[24px] bg-white px-5 py-6 shadow-[0_12px_40px_rgba(82,58,48,.045)] sm:px-8 sm:py-7" noValidate>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold">Find a Pet Boarding Hotel</h2>
              <p className="text-xs text-[#84736c]">Search as a guest, or <Link href="/auth/login" className="font-semibold text-[#a46e65] underline-offset-2 hover:underline">sign in as a member</Link></p>
            </div>
            <div className="space-y-3.5">
              <PetStayLocationSearch value={location} onChange={(selection) => { setLocation(selection); setError(""); }} />
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <label className="search-field block"><span className="field-label"><CalendarDays size={15} /> Drop-off Date</span><input type="date" value={dropoff} min={today} onChange={(e) => { setDropoff(e.target.value); if (pickup && e.target.value >= pickup) setPickup(""); }} aria-label="Drop-off date" /></label>
                <label className="search-field block"><span className="field-label"><CalendarDays size={15} /> Pick-up Date</span><input type="date" value={pickup} min={dropoff || today} onChange={(e) => setPickup(e.target.value)} aria-label="Pick-up date" /></label>
              </div>
              <div className="flex min-h-[72px] items-center gap-3 rounded-xl border border-[#ded8d2] px-4 py-3 transition-colors focus-within:border-[#C8877F] focus-within:ring-2 focus-within:ring-[#C8877F]/15">
                <PawPrint className="shrink-0 text-[#9f766d]" size={19} />
                <label className="min-w-0 flex-1"><span className="field-label mb-1">Your Pets</span><select value={petType} onChange={(e) => setPetType(e.target.value)} aria-label="Pet type" className="w-full cursor-pointer appearance-none bg-transparent text-[14px] text-[#635a57] outline-none"><option>Dog</option><option>Cat</option><option>Bird</option><option>Rabbit</option><option>Other</option></select></label>
                <div className="flex items-center gap-3 rounded-full bg-[#F8F6F0] px-2 py-1.5" aria-label="Number of pets"><button type="button" aria-label="Remove one pet" onClick={() => setPetCount((n) => Math.max(1, n - 1))} className="grid h-7 w-7 place-items-center rounded-full bg-white text-lg leading-none transition hover:bg-[#f1e2de]">−</button><span className="min-w-4 text-center text-sm font-semibold">{petCount}</span><button type="button" aria-label="Add one pet" onClick={() => setPetCount((n) => Math.min(10, n + 1))} className="grid h-7 w-7 place-items-center rounded-full bg-white text-lg leading-none transition hover:bg-[#f1e2de]">+</button></div>
                <ChevronDown size={16} className="hidden text-[#998b85] sm:block" />
              </div>
              {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
              <button type="submit" className="flex min-h-[62px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8877F] px-5 text-[18px] font-semibold text-white shadow-sm transition hover:bg-[#b8746c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#63463F] sm:text-[20px]">Find Pet Hotels <ArrowRight size={19} /></button>
            </div>
          </form>
        </section>

        <section className="pb-14 sm:pb-20">
          <div className="mb-7 flex items-center gap-3 sm:mb-9"><Tag size={22} strokeWidth={1.8} /><h2 className="text-[27px] font-semibold tracking-[-.7px] sm:text-[36px]">Promotions and Special Deals</h2></div>
          <div className="mx-auto grid max-w-[960px] gap-5 sm:grid-cols-2 sm:gap-7">
            {promotions.map((promo) => <article key={promo.title} className="group overflow-hidden rounded-[25px] bg-white shadow-[0_8px_24px_rgba(82,58,48,.045)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(82,58,48,.12)]">
              <div className="relative h-[205px] overflow-hidden sm:h-[225px]"><Image src={promo.image} alt="A relaxed golden dog enjoying a cozy stay" fill sizes="(max-width: 640px) 100vw, 480px" className="object-cover object-[center_60%] transition duration-500 group-hover:scale-[1.035]" /><span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#FFF2A8] px-3 py-1.5 text-[10px] font-bold tracking-[.09em] text-[#705634]"><Tag size={12} /> {promo.tag}</span></div>
              <div className="px-5 py-5"><h3 className="text-[19px] font-semibold leading-snug sm:text-[21px]">{promo.title}</h3><p className="mt-1.5 text-sm text-[#84736c]">{promo.detail}</p></div>
            </article>)}
          </div>
        </section>

        <section className="pb-16 sm:pb-24">
          <div className="mx-auto mb-9 max-w-2xl text-center sm:mb-11">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#ECD1CB] px-4 py-2 text-xs font-semibold text-[#9A554A]"><PawPrint size={15} /> #PetStay</span>
            <h2 className="mt-3 text-[30px] font-semibold tracking-[-.8px] sm:text-[38px]">Reviews from pet owners</h2>
            <p className="mx-auto mt-2 max-w-xl text-[15px] leading-relaxed text-[#655b57] sm:text-[17px]">Real stories from trips taken by pet owners and their furry companions across Thailand.</p>
            <div className="mt-4 inline-flex items-center gap-2 text-sm"><Star fill="#F5AD25" stroke="#F5AD25" size={19} /><strong>5.0</strong><span className="text-[#9a8d86]">from 10 reviews</span></div>
          </div>
          <div className="grid gap-4 md:grid-cols-3 md:gap-5">
            {reviews.map((review) => <article key={review.name} className="rounded-[20px] border border-[#e6edf6] bg-[#EDF4FC] p-5 shadow-[0_10px_20px_rgba(47,55,67,.08)] sm:p-6">
              <div className="mb-4 flex gap-1 text-[#F5AD25]" aria-label="5 out of 5 stars">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={17} fill="currentColor" strokeWidth={1.5} />)}</div>
              <p className="min-h-[94px] text-[14px] leading-[1.7] text-[#514945]">“{review.text}”</p>
              <div className="mt-4 flex items-center gap-3 border-t border-[#d7e0e9] pt-4"><div className="grid h-10 w-10 place-items-center rounded-full bg-[#e5c8bf] text-sm font-semibold text-[#80574f]">{review.name.slice(0, 1)}</div><div><p className="text-sm font-semibold">{review.name}</p><p className="mt-0.5 text-xs text-[#8b7c75]">{review.place}</p></div></div>
            </article>)}
          </div>
        </section>
      </div>

      <footer className="bg-[#C8877F] text-white">
        <div className="mx-auto grid max-w-[1440px] gap-9 px-6 py-12 sm:grid-cols-3 sm:px-10 sm:py-14 lg:px-[11%]">
          <div className="sm:col-span-3 sm:mb-1"><Link href="/" className="text-[27px] font-bold tracking-[-1px]">PetStay<span className="text-[#f7ded8]">.</span></Link><p className="mt-1 text-sm text-white/85">More happy trips. More wagging tails.</p></div>
          {footerGroups.map((group) => <div key={group.title}><h2 className="mb-4 text-sm font-semibold tracking-wide">{group.title}</h2><ul className="space-y-2.5">{group.links.map((link) => <li key={link}><a href="#" className="text-sm text-white/90 underline-offset-4 transition hover:text-white hover:underline">{link}</a></li>)}</ul></div>)}
        </div>
        <div className="border-t border-white/20 px-6 py-4 text-center text-xs text-white/75">© 2025 PetStay. Made for pets and the people who love them.</div>
      </footer>
    </main>
  );
}
