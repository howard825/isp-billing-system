import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — RMS Billing",
  description: "Privacy Policy and Data Protection notice for RMS Billing, Remote VPN, and RMS Internet Solution.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-400 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-10 space-y-6">
          <div className="border-b border-slate-800 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-3">
              <ShieldCheck className="w-4 h-4" /> Data Privacy Act of 2012 (RA 10173) Compliant
            </div>
            <h1 className="text-3xl font-extrabold text-white">Privacy Policy</h1>
            <p className="text-xs text-slate-400 mt-1">
              Effective Date: December 2026 • Operated by RMS Internet Solution (Santa Ana, Cagayan Valley, Philippines)
            </p>
          </div>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">1. Overview & Scope</h2>
            <p>
              <strong>RMS Billing</strong> (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;the Platform&rdquo;) provides cloud-connected ISP billing, subscriber management, MikroTik network automation, and standalone Remote VPN (SSTP) services. This Privacy Policy explains how we collect, store, process, and protect personal and technical data from ISP operators (Tenants), Remote VPN customers, and end-subscribers.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
              <li>
                <strong className="text-slate-200">ISP Operator (Tenant) Information:</strong> Company name, administrator name, email address, branch details, GCash/Maya payment receiving numbers, and optional Telegram Bot / Semaphore SMS Gateway configurations (API keys and sender names).
              </li>
              <li>
                <strong className="text-slate-200">Subscriber & Applicant Information:</strong> Full name, nickname (palayaw), mobile number, installation address, optional GPS coordinates (latitude/longitude) for fiber NAP mapping, and PPPoE/IPoE account identifiers.
              </li>
              <li>
                <strong className="text-slate-200">Remote VPN & Extra Port Customers:</strong> Full name, email address, hashed password, temporary 6-digit email OTP verification codes, router labels, assigned SSTP tunnel credentials (username, password, local/remote tunnel IP), Winbox/SSH port assignments, live connection status/uptime, and requested extra TCP port forwarding rules (label and target port).
              </li>
              <li>
                <strong className="text-slate-200">Billing & Payment Records:</strong> Monthly statements of account (SOA), invoice history, payment reference numbers, and uploaded GCash/Maya receipt images submitted through the Client Portal or Remote VPN Portal.
              </li>
              <li>
                <strong className="text-slate-200">Network & Router Credentials:</strong> MikroTik RouterOS IP addresses, API ports, usernames, and encrypted API passwords required strictly for automated PPPoE provisioning, live traffic monitoring, and overdue cut-off/reconnection.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">3. How We Use Collected Data</h2>
            <p className="text-slate-400">We process data strictly to deliver ISP billing, Remote VPN, and network operations:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
              <li>Generating monthly invoices, statements of account, and official receipts.</li>
              <li>Verifying account registrations via one-time 6-digit email OTP codes sent from <span className="text-slate-200">no-reply@swifftnet.site</span> (automatically deleted upon use or expiration).</li>
              <li>Processing uploaded GCash payment screenshots using local optical character recognition (OCR) to verify reference numbers, amounts, and recipient details for automated Remote VPN and extra port approval (with manual fallback review when needed).</li>
              <li>Auto-provisioning and managing SSTP VPN secrets, NAT port-forwarding rules, live connection monitoring, Kick/Reconnect controls, and automatic expiration disables on MikroTik VPN servers.</li>
              <li>Dispatching payment confirmations, VPN activation details, and expiration reminders via email (<span className="text-slate-200">vpn@swifftnet.site</span> / <span className="text-slate-200">billing@swifftnet.site</span>), Telegram, or configured Semaphore SMS gateways.</li>
              <li>Evaluating fiber installation coverage using applicant-submitted GPS pins and PON/NAP port records.</li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">4. Multi-Tenant Isolation & Security Safeguards</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
              <li>
                <strong className="text-slate-200">Strict Tenant Separation:</strong> Every ISP workspace is isolated by a unique Tenant ID. ISP operators can only view and manage their own branches, routers, subscribers, and financial records.
              </li>
              <li>
                <strong className="text-slate-200">Encryption & Access Control:</strong> All administrative and VPN portal routes require signed JWT authentication. User passwords are hashed using bcrypt, and MikroTik RouterOS API passwords are encrypted at rest using AES-256-CBC.
              </li>
              <li>
                <strong className="text-slate-200">Encrypted Transport:</strong> All traffic between browsers, frontend servers, and backend APIs is secured over HTTPS/TLS.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">5. Data Retention & Sharing</h2>
            <p className="text-slate-400">
              We do not sell, rent, or trade personal, VPN, or subscriber data to third parties. Temporary email OTP codes are permanently deleted immediately after verification or upon expiring after 10 minutes. For auto-verified Remote VPN and extra port orders, uploaded GCash receipt screenshots are automatically cleared from our database after verification to minimize stored data. Other records are retained only for as long as an account or ISP workspace remains active or as required for accounting and audit logs.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">6. Your Rights & Contact Information</h2>
            <p className="text-slate-400">
              Under the Philippine Data Privacy Act of 2012 (RA 10173), users have the right to access, correct, or request deletion of their personal data. Subscribers should contact their respective ISP branch administrator directly, while ISP SaaS tenants and Remote VPN customers may reach our Data Protection Officer at{" "}
              <span className="text-emerald-400 font-medium">support@swifftnet.site</span>.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}