import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@/lib/cache-tags";
import { getPageSlugs, getSetting } from "@/lib/data";
import { formatPhone } from "@/lib/india";
import { Icon } from "@/components/icon";
import { Logo } from "./header";

export async function Footer() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings, TAGS.pages);
  const [store, policies] = await Promise.all([getSetting("store"), getPageSlugs("policy")]);
  return (
    <footer className="mt-auto border-t border-line bg-sand/60">
      <div className="container-x grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo className="h-8 w-auto" />
          <p className="mt-4 max-w-xs text-[14.5px] leading-6 text-ink-soft">
            Authentic Ayurvedic herbs — cleaned, sorted and hygienically packed with pharmacy-grade care.
          </p>
          <div className="mt-5 flex gap-2">
            {store.instagram && (
              <a href={store.instagram} target="_blank" rel="noopener" aria-label="Instagram" className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/10 bg-white hover:text-brand">
                <Icon name="instagram" />
              </a>
            )}
            {store.facebook && (
              <a href={store.facebook} target="_blank" rel="noopener" aria-label="Facebook" className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/10 bg-white hover:text-brand">
                <Icon name="facebook" />
              </a>
            )}
            <a href={`https://wa.me/91${store.whatsapp}`} target="_blank" rel="noopener" aria-label="WhatsApp" className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/10 bg-white text-leaf hover:text-leaf-700">
              <Icon name="whatsapp" filled />
            </a>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 md:col-span-5">
          <div>
            <h3 className="mb-3 font-sans text-[13px] font-bold uppercase tracking-widest text-ink">Shop</h3>
            <ul className="space-y-2.5 text-[14.5px] text-ink-soft">
              <li><Link className="hover:text-brand" href="/products/vedyana-suprabhat-churna">Suprabhat Churna</Link></li>
              <li><Link className="hover:text-brand" href="/collections/all">All products</Link></li>
              <li><Link className="hover:text-brand" href="/track">Track order</Link></li>
              <li><Link className="hover:text-brand" href="/pages/faq">FAQ</Link></li>
              <li><Link className="hover:text-brand" href="/pages/about-us">Our story</Link></li>
              <li><Link className="hover:text-brand" href="/pages/certificates">Certificates</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 font-sans text-[13px] font-bold uppercase tracking-widest text-ink">Policies</h3>
            <ul className="space-y-2.5 text-[14.5px] text-ink-soft">
              {policies.map((p) => (
                <li key={p.slug}><Link className="hover:text-brand" href={`/policies/${p.slug}`}>{p.title}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="md:col-span-3">
          <h3 className="mb-3 font-sans text-[13px] font-bold uppercase tracking-widest text-ink">Contact</h3>
          <ul className="space-y-3 text-[14.5px] text-ink-soft">
            <li className="flex gap-2.5"><Icon name="whatsapp" filled className="mt-0.5 h-4 w-4 shrink-0 text-leaf" /><a href={`https://wa.me/91${store.whatsapp}`} className="hover:text-brand">{formatPhone(store.whatsapp)}</a></li>
            <li className="flex gap-2.5"><Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0" /><a href={`mailto:${store.email}`} className="break-all hover:text-brand">{store.email}</a></li>
            <li className="flex gap-2.5"><Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0" />{store.supportHours}</li>
            <li className="flex gap-2.5"><Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0" /><span>{store.address}, {store.city}, {store.state} {store.pincode}</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-x flex flex-col gap-3 py-5 text-[12.5px] text-muted md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {store.legalName}. All rights reserved.</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            {store.fssai && <span>FSSAI Lic. No. {store.fssai}</span>}
            {store.gstin && <span>GSTIN {store.gstin}</span>}
          </p>
          <p className="flex items-center gap-2 font-semibold text-ink-soft">
            <Icon name="lock" className="h-3.5 w-3.5" /> UPI · Cards · Net banking · COD
          </p>
        </div>
      </div>
    </footer>
  );
}

export async function WhatsAppFloat() {
  const store = await getSetting("store");
  return (
    <a
      href={`https://wa.me/91${store.whatsapp}?text=${encodeURIComponent("Hi Vedyana, I have a question.")}`}
      target="_blank"
      rel="noopener"
      aria-label="Chat with us on WhatsApp"
      className="no-print fixed bottom-20 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lift transition hover:scale-105 md:bottom-6 md:right-6 md:h-14 md:w-14"
    >
      <Icon name="whatsapp" filled className="h-7 w-7" />
    </a>
  );
}
