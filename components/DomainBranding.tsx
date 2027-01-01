"use client";

import { useEffect } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";
const MAIN_DOMAINS = ["swifftnet.site", "www.swifftnet.site", "localhost", "127.0.0.1"];

export default function DomainBranding() {
  useEffect(() => {
    const hostname = window.location.hostname.toLowerCase().replace(/^www\./, "");
    const isMain = MAIN_DOMAINS.includes(hostname) || hostname.endsWith(".vercel.app");

    if (isMain) {
      document.title = "RMS Billing System";
      return;
    }

    fetch(`${API_BASE}/api/public/tenant-by-domain?domain=${encodeURIComponent(hostname)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((tenant) => {
        if (!tenant) return;

        // 1. Palitan ang browser tab title ng Company Name ng ISP owner
        if (tenant.companyName) {
          document.title = `${tenant.companyName} — Client Portal`;
        }

        // 2. Palitan ang favicon ng Logo ng ISP owner
        if (tenant.logoUrl) {
          // Tanggalin muna ang default Next.js icon links
          const existingIcons = document.querySelectorAll("link[rel*='icon']");
          existingIcons.forEach((el) => el.remove());

          const link = document.createElement("link");
          link.rel = "icon";
          link.href = tenant.logoUrl;
          document.head.appendChild(link);
        }
      })
      .catch(() => {});
  }, []);

  return null;
}