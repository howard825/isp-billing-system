import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "RMS Billing System",
  description: "RMS Billing System",
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var host = (window.location.hostname || "").toLowerCase().replace(/^www\\./, "");
                  var mainDomains = ["swifftnet.site", "localhost", "127.0.0.1"];
                  var isMain = mainDomains.indexOf(host) !== -1 || host.endsWith(".vercel.app");
                  if (!host || isMain) return;

                  fetch("${API_BASE}/api/public/tenant-by-domain?domain=" + encodeURIComponent(host))
                    .then(function (res) { return res.ok ? res.json() : null; })
                    .then(function (tenant) {
                      if (!tenant) return;
                      if (tenant.companyName) {
                        document.title = tenant.companyName + " — Client Portal";
                      }
                      if (tenant.logoUrl) {
                        var existing = document.querySelectorAll("link[rel*='icon']");
                        existing.forEach(function (el) { el.remove(); });
                        var link = document.createElement("link");
                        link.rel = "icon";
                        link.href = tenant.logoUrl;
                        document.head.appendChild(link);
                      }
                    })
                    .catch(function () {});
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}