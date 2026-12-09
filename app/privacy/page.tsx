import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — RMS Billing",
  description: "Privacy Policy and Data Protection notice for RMS Billing and RMS Internet Solution.",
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
              <strong>RMS Billing</strong> (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;the Platform&rdquo;) provides cloud-connected ISP billing, subscriber management, and MikroTik network automation tools. This Privacy Policy explains how we collect, store, process, and protect personal and technical data from ISP operators (Tenants) and their end-subscribers.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
              <li>
                <strong className="text-slate-200">ISP Operator (Tenant) Information:</strong> Company name, administrator name, email address, branch details, GCash/Maya payment receiving numbers, and optional Telegram Bot / SMS Gateway configurations.
              </li>
              <li>
                <strong className="text-slate-200">Subscriber & Applicant Information:</strong> Full name, nickname (palayaw), mobile number, installation address, optional GPS coordinates (latitude/longitude) for fiber NAP mapping, and PPPoE/IPoE account identifiers.
              </li>
              <li>
                <strong className="text-slate-200">Billing & Payment Records:</strong> Monthly statements of account (SOA), invoice history, payment reference numbers, and uploaded GCash/Maya receipt images submitted through the Client Portal.
              </li>
              <li>
                <strong className="text-slate-200">Network & Router Credentials:</strong> MikroTik RouterOS IP addresses, API ports, usernames, and encrypted API passwords required strictly for automated PPPoE provisioning, live traffic monitoring, and overdue cut-off/reconnection.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">3. How We Use Collected Data</h2>
            <p className="text-slate-400">We process data strictly to deliver ISP billing and network operations:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
              <li>Generating monthly invoices, statements of account, and official receipts.</li>
              <li>Verifying subscriber payment proofs and automating service reconnection or disconnection on bound MikroTik routers.</li>
              <li>Dispatching payment and due-date notifications via Telegram or configured SMS gateways.</li>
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
                <strong className="text-slate-200">Encryption & Access Control:</strong> All administrative routes require signed JWT authentication. User passwords are hashed using bcrypt, and MikroTik RouterOS API passwords are encrypted at rest using AES-256-CBC.
              </li>
              <li>
                <strong className="text-slate-200">Encrypted Transport:</strong> All traffic between browsers, frontend servers, and backend APIs is secured over HTTPS/TLS.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">5. Data Retention & Sharing</h2>
            <p className="text-slate-400">
              We do not sell, rent, or trade personal or subscriber data to third parties. Data is retained only for as long as an ISP workspace remains active or as required for accounting and audit logs. ISP administrators may edit or delete subscriber records at any time from their dashboard.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">6. Your Rights & Contact Information</h2>
            <p className="text-slate-400">
              Under the Philippine Data Privacy Act of 2012 (RA 10173), users have the right to access, correct, or request deletion of their personal data. Subscribers should contact their respective ISP branch administrator directly, while ISP SaaS tenants may reach our Data Protection Officer at{" "}
              <span className="text-emerald-400 font-medium">support@swifftnet.site</span>.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}