import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Phone, Mail, MapPin } from "lucide-react";

function str(v: unknown, fallback: string) {
  if (typeof v === "string" && v.trim()) return v.trim();
  return fallback;
}

export async function SiteFooter() {
  let siteName = "RohanReality";
  let supportPhone = "+91 98XX-XXX-XXX";
  let supportEmail = "support@rohanreality.in";
  try {
    const s = await apiFetch<Record<string, unknown>>("/api/public/cms/settings");
    siteName = str(s.siteName, siteName);
    supportPhone = str(s.supportPhone, supportPhone);
    supportEmail = str(s.supportEmail, supportEmail);
  } catch {
    // defaults
  }

  return (
    <footer className="bg-brand-deep text-white">
      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid gap-12 md:grid-cols-12">
          {/* Column 1 — Brand */}
          <div className="md:col-span-4">
            <div className="flex items-center gap-3">
              <svg width="38" height="38" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="ft-gold" x1="12" y1="8" x2="36" y2="40">
                    <stop offset="0%" stopColor="#e8c15a" />
                    <stop offset="40%" stopColor="#d4a030" />
                    <stop offset="70%" stopColor="#f0d060" />
                    <stop offset="100%" stopColor="#c89520" />
                  </linearGradient>
                </defs>
                <rect width="48" height="48" rx="12" fill="#111" />
                <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke="#c89520" strokeOpacity="0.3" />
                <path d="M14.5 37V11.5h9.2c2.2 0 3.9.6 5.1 1.8 1.2 1.2 1.8 2.8 1.8 4.7 0 1.5-.4 2.8-1.2 3.9-.8 1.1-2 1.8-3.4 2.1L33.5 37h-4.8l-6.8-12.2h-2.6V37h-4.8zm4.8-16.2h4.2c1.1 0 2-.3 2.6-1 .6-.6.9-1.5.9-2.5s-.3-1.8-.9-2.4c-.6-.6-1.5-1-2.6-1h-4.2v6.9z" fill="url(#ft-gold)" />
                <path d="M18 9l2-2.5 2 1.5 2-1.5 2-1.5 2 1.5 2-1.5L32 9h-14z" fill="url(#ft-gold)" fillOpacity="0.45" />
              </svg>
              <div>
                <span className="text-xl font-bold text-white">{siteName}</span>
                <span className="block text-[9px] font-semibold uppercase tracking-[.25em] text-amber-400/60">Luxury Living</span>
              </div>
            </div>
            <p className="mt-4 text-sm text-white/60 leading-relaxed">
              Your trusted property marketplace in Mangalore. Browse verified listings,
              connect with genuine owners and agents, and find your dream home.
            </p>

            {/* Contact info */}
            <div className="mt-6 space-y-3">
              <a
                href={`tel:${supportPhone.replace(/\s/g, "")}`}
                className="group flex items-center gap-3 text-sm text-white/70 transition-colors hover:text-white"
              >
                <div className="flex size-9 items-center justify-center rounded-lg bg-white/10">
                  <Phone className="size-4" />
                </div>
                {supportPhone}
              </a>
              <a
                href={`mailto:${supportEmail}`}
                className="group flex items-center gap-3 text-sm text-white/70 transition-colors hover:text-white"
              >
                <div className="flex size-9 items-center justify-center rounded-lg bg-white/10">
                  <Mail className="size-4" />
                </div>
                {supportEmail}
              </a>
              <div className="flex items-center gap-3 text-sm text-white/70">
                <div className="flex size-9 items-center justify-center rounded-lg bg-white/10">
                  <MapPin className="size-4" />
                </div>
                Mangalore, Karnataka, India
              </div>
            </div>
          </div>

          {/* Column 2 — Quick Links */}
          <div className="md:col-span-2 md:col-start-6">
            <h4 className="mb-5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">
              Quick Links
            </h4>
            <ul className="space-y-3 text-sm">
              {[
                { href: "/listings?purpose=buy", label: "Buy Property" },
                { href: "/listings?purpose=rent", label: "Rent Property" },
                { href: "/list-your-property", label: "Sell Property" },
                { href: "/seller/properties/new", label: "Post Property" },
                { href: "/localities", label: "All Localities" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-white/60 transition-colors hover:text-white"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3 — Property Types */}
          <div className="md:col-span-2">
            <h4 className="mb-5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">
              Property Types
            </h4>
            <ul className="space-y-3 text-sm">
              {[
                { href: "/listings?type=apartment", label: "Apartments" },
                { href: "/listings?type=independent-house", label: "Houses" },
                { href: "/listings?type=villa", label: "Villas" },
                { href: "/listings?type=plot", label: "Plots & Land" },
                { href: "/listings?type=commercial", label: "Commercial" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-white/60 transition-colors hover:text-white"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4 — Company */}
          <div className="md:col-span-2">
            <h4 className="mb-5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">
              Company
            </h4>
            <ul className="space-y-3 text-sm">
              {[
                { href: "/about", label: "About Us" },
                { href: "/contact", label: "Contact" },
                { href: "/login", label: "Sign In" },
                { href: "/terms", label: "Terms" },
                { href: "/privacy", label: "Privacy" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-white/60 transition-colors hover:text-white"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10 mt-0">
        <div className="mx-auto max-w-7xl flex flex-col items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-6 sm:flex-row">
          <span className="text-xs text-white/40">
            &copy; {new Date().getFullYear()} {siteName}. All rights reserved.
          </span>
          <div className="flex gap-5">
            <Link href="/privacy" className="text-xs text-white/40 transition-colors hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="text-xs text-white/40 transition-colors hover:text-white">
              Terms
            </Link>
            <Link href="/contact" className="text-xs text-white/40 transition-colors hover:text-white">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
