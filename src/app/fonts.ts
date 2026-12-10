import localFont from "next/font/local";

// Self-hosted fonts: no request to Google at runtime, served from your own domain.
export const heading = localFont({
  src: "../fonts/fraunces.woff2",
  variable: "--font-heading",
  weight: "300 800",
  display: "swap",
  preload: true,
  fallback: ["Georgia", "serif"],
});

export const body = localFont({
  src: "../fonts/jakarta.woff2",
  variable: "--font-body",
  weight: "300 800",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "Segoe UI", "Roboto", "sans-serif"],
});
