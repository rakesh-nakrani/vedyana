/** Cache tags used by the storefront. Admin saves refresh these. */
export const TAGS = {
  settings: "settings",
  catalog: "catalog",
  reviews: "reviews",
  pages: "pages",
} as const;
export type CacheTag = (typeof TAGS)[keyof typeof TAGS];
