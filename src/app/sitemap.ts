import type { MetadataRoute } from "next";
import { getPageSlugs, getProductSlugs } from "@/lib/data";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [products, pages, policies] = await Promise.all([getProductSlugs(), getPageSlugs("page"), getPageSlugs("policy")]);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    ...products.map((s) => ({ url: `${base}/products/${s}`, changeFrequency: "weekly" as const, priority: 0.9 })),
    { url: `${base}/collections/all`, changeFrequency: "weekly", priority: 0.6 },
    ...pages.map((p) => ({ url: `${base}/pages/${p.slug}`, lastModified: p.updatedAt, priority: 0.5 })),
    { url: `${base}/pages/faq`, priority: 0.5 },
    { url: `${base}/pages/certificates`, priority: 0.4 },
    ...policies.map((p) => ({ url: `${base}/policies/${p.slug}`, lastModified: p.updatedAt, priority: 0.2 })),
  ];
}
