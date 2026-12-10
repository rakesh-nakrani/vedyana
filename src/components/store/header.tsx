import Link from "next/link";
import Image from "next/image";
import { getSetting } from "@/lib/data";
import { Icon } from "@/components/icon";
import { CartButton, MobileMenu } from "./header-client";

export const NAV = [
  { href: "/products/vedyana-suprabhat-churna", label: "Shop" },
  { href: "/pages/about-us", label: "Our Story" },
  { href: "/pages/certificates", label: "Certificates" },
  { href: "/pages/faq", label: "FAQ" },
  { href: "/pages/contact", label: "Contact" },
];

export async function AnnouncementBar() {
  const home = await getSetting("home");
  const items = home.announcements.filter(Boolean);
  if (!items.length) return null;
  const row = [...items, ...items, ...items];
  return (
    <div className="overflow-hidden bg-ink text-[12.5px] font-medium tracking-wide text-white/90">
      <div className="flex w-max animate-marquee gap-10 py-2 pl-10 hover:[animation-play-state:paused]">
        {[...row, ...row].map((t, i) => (
          <span key={i} className="flex items-center gap-10 whitespace-nowrap">
            {t}
            <span className="text-leaf-100/60" aria-hidden>✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Logo({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <Image
      src="/images/logo.png"
      alt="Vedyana"
      width={947}
      height={275}
      priority
      sizes="140px"
      className={className}
    />
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/90 backdrop-blur-md supports-[backdrop-filter]:bg-cream/75">
      <div className="container-x flex h-16 items-center justify-between gap-4 md:h-[72px]">
        <div className="flex items-center gap-2 md:hidden">
          <MobileMenu nav={NAV} />
        </div>
        <Link href="/" className="shrink-0" aria-label="Vedyana home">
          <Logo className="h-7 w-auto md:h-8" />
        </Link>
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-[14.5px] font-semibold text-ink-soft transition hover:text-brand">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link
            href="/track"
            className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-[13.5px] font-semibold text-ink-soft hover:bg-white sm:flex"
          >
            <Icon name="box" className="h-[18px] w-[18px]" /> Track order
          </Link>
          <CartButton />
        </div>
      </div>
    </header>
  );
}
