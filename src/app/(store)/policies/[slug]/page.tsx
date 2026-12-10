import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPage, getPageSlugs } from "@/lib/data";
import { Markdown } from "@/lib/markdown";

export async function generateStaticParams() {
  const list = await getPageSlugs("policy");
  return (list.length ? list.map((p) => p.slug) : ["shipping-policy"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  return page ? { title: page.title, description: page.seoDescription || undefined, alternates: { canonical: `/policies/${slug}` } } : {};
}

export default function PolicyPage(props: PageProps<"/policies/[slug]">) {
  return (
    <Suspense fallback={<div className="container-x py-16"><div className="h-80 animate-pulse rounded-3xl bg-sand" /></div>}>
      <PolicyView params={props.params} />
    </Suspense>
  );
}

async function PolicyView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page || page.kind !== "policy") notFound();
  const updated = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(new Date(page.updatedAt));
  return (
    <article className="container-x max-w-3xl py-12 md:py-16">
      <p className="eyebrow">Policy</p>
      <h1 className="mt-2 text-4xl font-semibold">{page.title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-8"><Markdown source={page.body} /></div>
    </article>
  );
}
