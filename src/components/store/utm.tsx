"use client";
import { useEffect } from "react";

/** Remembers where the visitor came from (UTM tags / referrer) to show it on the order in admin. */
export function UtmCapture() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("vd_src")) return;
      const p = new URLSearchParams(location.search);
      const src: Record<string, string> = {};
      for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid", "gclid"]) {
        const v = p.get(k);
        if (v) src[k] = v.slice(0, 200);
      }
      if (document.referrer && !document.referrer.includes(location.host)) src.referrer = document.referrer.slice(0, 200);
      src.landing = location.pathname.slice(0, 200);
      sessionStorage.setItem("vd_src", JSON.stringify(src));
    } catch {}
  }, []);
  return null;
}
