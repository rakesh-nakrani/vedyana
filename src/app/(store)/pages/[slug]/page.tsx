import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPage, getPageSlugs, getSetting } from "@/lib/data";
import { Markdown } from "@/lib/markdown";
import { formatPhone } from "@/lib/india";
import { Icon } from "@/components/icon";
import { FaqJsonLd, FaqList } from "@/components/store/faq";
import { ContactForm } from "./contact-form";

const SPECIAL = ["certificates", "faq"];

export async function generateStaticParams() {
  const pages = await getPageSlugs("page");
  return [...pages.map((p) => p.slug), ...SPECIAL].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/pages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "certificates") return { title: "Certificates & licences", description: "Vedyana's FSSAI licence, GST registration, Udyam registration and ISO certification." };
  if (slug === "faq") return { title: "Frequently asked questions", description: "Answers about Vedyana orders, shipping, cash on delivery, returns and product usage." };
  const page = await getPage(slug);
  if (!page) return {};
  return { title: page.title, description: page.seoDescription || undefined, alternates: { canonical: `/pages/${slug}` } };
}

export default function Page(props: PageProps<"/pages/[slug]">) {
  return (
    <Suspense fallback={<div className="container-x py-16"><div className="h-80 animate-pulse rounded-3xl bg-sand" /></div>}>
      <PageView params={props.params} />
    </Suspense>
  );
}

async function PageView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "certificates") return <Certificates />;
  if (slug === "faq") return <Faq />;
  const page = await getPage(slug);
  if (!page) notFound();
  if (slug === "contact") return <Contact intro={page.body} />;

  return (
    <>
      <section className="relative overflow-hidden bg-sand/60">
        <div className="container-x grid items-center gap-8 py-12 md:grid-cols-2 md:py-16">
          <div>
            <p className="eyebrow">Vedyana</p>
            <h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">{page.title}</h1>
            {page.seoDescription && <p className="mt-4 max-w-lg text-[16.5px] text-ink-soft">{page.seoDescription}</p>}
          </div>
          {slug === "about-us" && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-soft">
              <Image src="/images/suprabhat-ingredients.jpg" alt="Herbs used by Vedyana" fill priority sizes="(min-width: 768px) 50vw, 92vw" className="object-cover" />
            </div>
          )}
        </div>
      </section>
      <article className="container-x max-w-3xl py-12 md:py-16">
        <Markdown source={page.body} />
        {slug === "about-us" && (
          <div className="mt-12 flex flex-wrap gap-3">
            <Link href="/products/vedyana-suprabhat-churna" className="btn-primary">Shop our herbs</Link>
            <Link href="/pages/certificates" className="btn-ghost">Our certificates</Link>
          </div>
        )}
      </article>
    </>
  );
}

async function Certificates() {
  const certs = await getSetting("certificates");
  return (
    <div className="container-x py-12 md:py-16">
      <p className="eyebrow">Trust & quality</p>
      <h1 className="mt-2 text-4xl font-semibold">Certificates & licences</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">Vedyana herbs are processed and packed under licensed, certified conditions.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {certs.map((c) => (
          <div key={c.title} className="card flex items-start gap-4 p-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-leaf-50 text-leaf-600"><Icon name="badge" className="h-6 w-6" /></span>
            <div className="flex-1">
              <h2 className="font-sans text-lg font-bold">{c.title}</h2>
              {c.number && <p className="mt-0.5 font-mono text-[14px] text-ink-soft">{c.number}</p>}
              {c.file && (
                <a href={c.file} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  View certificate <Icon name="arrow" className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function Faq() {
  const groups = await getSetting("faq");
  const all = groups.flatMap((g) => g.items);
  return (
    <div className="container-x max-w-3xl py-12 md:py-16">
      <FaqJsonLd items={all} />
      <p className="eyebrow">Help</p>
      <h1 className="mt-2 text-4xl font-semibold">Frequently asked questions</h1>
      {groups.map((g) => (
        <section key={g.group} className="mt-10">
          <h2 className="mb-4 text-2xl font-semibold">{g.group}</h2>
          <FaqList items={g.items} />
        </section>
      ))}
    </div>
  );
}

async function Contact({ intro }: { intro: string }) {
  const s = await getSetting("store");
  const cards = [
    { icon: "whatsapp" as const, title: "WhatsApp", value: formatPhone(s.whatsapp), href: `https://wa.me/91${s.whatsapp}`, note: "Fastest reply" },
    { icon: "phone" as const, title: "Call us", value: formatPhone(s.phone), href: `tel:+91${s.phone}`, note: s.supportHours },
    { icon: "mail" as const, title: "Email", value: s.email, href: `mailto:${s.email}`, note: "We reply within a day" },
  ];
  return (
    <div className="container-x py-12 md:py-16">
      <p className="eyebrow">We&apos;re here to help</p>
      <h1 className="mt-2 text-4xl font-semibold">Contact us</h1>
      <div className="mt-3 max-w-2xl"><Markdown source={intro} /></div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <a key={c.title} href={c.href} className="card flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift" target={c.icon === "whatsapp" ? "_blank" : undefined} rel="noopener">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-leaf-50 text-leaf-600"><Icon name={c.icon} filled={c.icon === "whatsapp"} /></span>
            <span>
              <span className="block font-bold">{c.title}</span>
              <span className="block break-all text-ink-soft">{c.value}</span>
              <span className="mt-1 block text-xs text-muted">{c.note}</span>
            </span>
          </a>
        ))}
      </div>
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-sans text-lg font-bold">Send us a message</h2>
          <p className="mt-1 text-sm text-muted">We&apos;ll get back to you on WhatsApp or a call.</p>
          <ContactForm />
        </div>
        <div className="card p-6">
          <h2 className="font-sans text-lg font-bold">Address</h2>
          <p className="mt-2 leading-7 text-ink-soft">
            {s.legalName}<br />{s.address}<br />{s.city}, {s.state} {s.pincode}
          </p>
          {s.gstin && <p className="mt-4 text-sm text-muted">GSTIN: {s.gstin}</p>}
          {s.fssai && <p className="text-sm text-muted">FSSAI Lic. No.: {s.fssai}</p>}
        </div>
      </div>
    </div>
  );
}
