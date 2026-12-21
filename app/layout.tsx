import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";
const MAIN_DOMAINS = ["swifftnet.site", "www.swifftnet.site", "localhost", "127.0.0.1"];

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const rawHost = headersList.get("host") || "";
  const host = rawHost.toLowerCase().split(":")[0].replace(/^www\./, "");

  const isMain = MAIN_DOMAINS.includes(host) || host.endsWith(".vercel.app");

  if (!host || isMain) {
    return {
      title: "RMS Billing — ISP Billing & Network Operations",
      description: "Manage subscribers, monthly bills, payments, branches, and MikroTik connections.",
    };
  }

  try {
    const res = await fetch(
      `${API_BASE}/api/public/tenant-by-domain?domain=${encodeURIComponent(host)}`,
      { next: { revalidate: 300 } }
    );
    if (res.ok) {
      const tenant = await res.json();
      return {
        title: `${tenant.companyName} — Client Portal`,
        description: tenant.heroSubtitle || `Subscriber Portal & Billing for ${tenant.companyName}`,
        icons: tenant.logoUrl
          ? {
              icon: tenant.logoUrl,
              apple: tenant.logoUrl,
            }
          : undefined,
      };
    }
  } catch {
    // fallback if API is unreachable
  }

  return {
    title: "Client Portal",
    description: "Subscriber Self-Service Portal",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}