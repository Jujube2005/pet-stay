import Link from "next/link";

const navigation = [
  { label: "My Bookings", href: "/protected" },
  { label: "My Pets", href: "/protected" },
  { label: "Profile", href: "/auth/login" },
];

export function SiteHeader() {
  return (
    <header className="flex h-[88px] items-center justify-between sm:h-[112px]">
      <Link href="/" className="text-[30px] font-bold tracking-[-1.6px] sm:text-[38px]">
        PetStay<span className="text-[#C8877F]">.</span>
      </Link>
      <nav aria-label="Main navigation" className="flex items-center gap-4 text-[13px] text-[#594b47] sm:gap-8 sm:text-[15px]">
        {navigation.map((item) => (
          <Link key={item.label} className="transition-colors hover:text-[#C8877F]" href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
