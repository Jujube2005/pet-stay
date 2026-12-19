import Link from "next/link";

const footerGroups = [
  { title: "Help", links: ["Help Center", "FAQs", "Privacy Policy", "Cookie Policy"] },
  { title: "Legal", links: ["Terms of Use", "Digital Services Act (EU)", "Content Guidelines & Reporting", "Modern Slavery Statement"] },
  { title: "Company", links: ["About Us", "Careers", "Press", "Featured Guides"] },
];

export function SiteFooter() {
  return (
    <footer className="bg-[#C8877F] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-9 px-6 py-12 sm:grid-cols-3 sm:px-10 sm:py-14 lg:px-[11%]">
        <div className="sm:col-span-3 sm:mb-1">
          <Link href="/" className="text-[27px] font-bold tracking-[-1px]">
            PetStay<span className="text-[#f7ded8]">.</span>
          </Link>
          <p className="mt-1 text-sm text-white/85">More happy trips. More wagging tails.</p>
        </div>
        {footerGroups.map((group) => (
          <div key={group.title}>
            <h2 className="mb-4 text-sm font-semibold tracking-wide">{group.title}</h2>
            <ul className="space-y-2.5">
              {group.links.map((link) => (
                <li key={link}>
                  <a href="#" className="text-sm text-white/90 underline-offset-4 transition hover:text-white hover:underline">
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/20 px-6 py-4 text-center text-xs text-white/75">
        © 2026 PetStay. Made for pets and the people who love them.
      </div>
    </footer>
  );
}
