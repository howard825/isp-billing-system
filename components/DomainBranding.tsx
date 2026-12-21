"use client";

import { useEffect } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";
const MAIN_DOMAINS = ["swifftnet.site", "www.swifftnet.site", "localhost", "127.0.0.1"];

export default function DomainBranding() {
  useEffect(() => {
    const hostname = window.location.hostname.toLowerCase().replace(/^www\./, "");
    const isMain = MAIN_DOMAINS.includes(hostname) || hostname.endsWith(".vercel.app");
    if (isMain) return;

    fetch(`${API_BASE}/api/public/tenant-by-domain?domain=${encodeURIComponent(hostname)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((tenant) => {
        if (!tenant) return;

        // Update browser tab title
        document.title = `${tenant.companyName} — Client Portal`;

        // Update favicon
        if (tenant.logoUrl) {
          let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
          if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            document.head.appendChild(link);
          }
          link.href = tenant.logoUrl;
        }
      })
      .catch(() => {});
  }, []);

  return null;
}