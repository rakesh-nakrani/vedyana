/** Public base URL of the store, without a trailing slash. */
export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
