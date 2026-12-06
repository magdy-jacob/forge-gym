"use client";
import { useEffect } from "react";
import { api } from "@/lib/data";

// Applies the uploaded logo as the tab icon and the uploaded image as the share preview.
// The placeholders in /public/brand are already in the server metadata; this swaps them once
// an admin has uploaded real artwork.
export function BrandAssets() {
  useEffect(() => {
    let stop = false;
    const apply = async () => {
      try {
        const b = await api.getBranding();
        if (stop) return;
        if (b.logo_url) {
          let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
          if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            document.head.appendChild(link);
          }
          link.removeAttribute("type");
          link.href = b.logo_url;
        }
        if (b.og_url) {
          let m = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
          if (!m) {
            m = document.createElement("meta");
            m.setAttribute("property", "og:image");
            document.head.appendChild(m);
          }
          m.content = b.og_url;
        }
      } catch {
        /* keep the placeholders */
      }
    };
    void apply();
    const onBrand = () => void apply();
    window.addEventListener("forge:brand", onBrand);
    return () => {
      stop = true;
      window.removeEventListener("forge:brand", onBrand);
    };
  }, []);
  return null;
}
