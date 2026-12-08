"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageIntro, FieldLabel } from "@/components/site/page-intro";
import { apiFetch } from "@/lib/api";
import { track } from "@/lib/track";
import { useSiteSettings } from "@/lib/use-site-settings";
import { HoneypotField } from "@/components/site/honeypot-field";
import { GoogleRatingBadge } from "@/components/site/google-rating-badge";

export default function ContactPage() {
  const settings = useSiteSettings();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="bg-background">
      <PageIntro
        watermark={"Contact"}
        eyebrow="Contact"
        title="Speak with"
        accent="our team"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Contact" }]}
        lead="Questions about a residence, listing with us, or how verification works. Write to us and a member of the team will respond personally."
      />

      <div className="mx-auto grid max-w-7xl gap-16 px-6 py-16 lg:grid-cols-12 lg:px-10 lg:py-24">
        <section className="lg:col-span-5">
          <dl className="divide-y divide-border border-y border-border">
            {settings.supportPhone && (
              <InfoRow label="Telephone">
                <a href={`tel:${settings.supportPhone.replace(/\s/g, "")}`} className="hover:text-primary">
                  {settings.supportPhone}
                </a>
              </InfoRow>
            )}
            {settings.supportEmail && (
              <InfoRow label="Email">
                <a href={`mailto:${settings.supportEmail}`} className="hover:text-primary">
                  {settings.supportEmail}
                </a>
              </InfoRow>
            )}
            {settings.address && <InfoRow label="Office">{settings.address}</InfoRow>}
            <InfoRow label="Hours">{settings.operatingHours || "Mon – Sat: 9:00 AM – 7:00 PM"}</InfoRow>
            {settings.reraNumber && <InfoRow label="RERA">{settings.reraNumber}</InfoRow>}
          </dl>

          <GoogleRatingBadge settings={settings} className="mt-8" />

          <div className="frame-gold relative mt-12 overflow-hidden bg-muted">
            <iframe
              title="Office location"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d124456.40643589798!2d74.81602!3d12.91409!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ba35a4c37bf488f%3A0x827bbc7a74fcfe64!2sMangalore%2C%20Karnataka!5e0!3m2!1sen!2sin!4v1"
              className="block h-[300px] w-full border-0 grayscale-[0.85] sepia-[0.15]"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </section>

        <section className="lg:col-span-7">
          <div className="border border-border bg-card p-8 md:p-12">
            <p className="eyebrow">Correspondence</p>
            <h2 className="mt-4 text-[2.2rem] font-normal leading-tight">
              Send a <em className="font-light text-primary">message</em>
            </h2>
            <div className="gold-rule-left mt-6 w-24" />

            <div className="mt-10">
              {error ? (
                <div role="alert" className="mb-6 border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>
              ) : null}
              {done ? (
                <div className="border border-gold/50 bg-accent-soft p-6">
                  <p className="font-display text-2xl">Thank you.</p>
                  <p className="mt-2 text-sm text-muted-foreground">Your message has been received. We will be in touch shortly.</p>
                </div>
              ) : (
                <div className="grid gap-6">
                  <HoneypotField value={website} onChange={setWebsite} />
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <FieldLabel>Name *</FieldLabel>
                      <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                      {name.length > 0 && !name.trim() && <p className="mt-1 text-xs text-destructive">Name is required</p>}
                    </div>
                    <div>
                      <FieldLabel>Telephone</FieldLabel>
                      <Input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" />
                    </div>
                  </div>
                  <div>
                    <FieldLabel>Email</FieldLabel>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                  </div>
                  <div>
                    <FieldLabel>How may we help? *</FieldLabel>
                    <Textarea rows={6} value={message} onChange={(e) => setMessage(e.target.value)} />
                    {message.length > 0 && !message.trim() && <p className="mt-1 text-xs text-destructive">Message is required</p>}
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn-lux disabled:pointer-events-none disabled:opacity-40"
                      disabled={loading || !name.trim() || !message.trim()}
                      onClick={async () => {
                        setLoading(true);
                        setError(null);
                        try {
                          await apiFetch<{ ok: boolean }>("/api/public/contact", {
                            body: {
                              name: name.trim(),
                              phone: phone.trim() || null,
                              email: email.trim() || null,
                              message: message.trim(),
                              website,
                            },
                          });
                          track("generate_lead", { lead_source: "contact" });
                          setDone(true);
                        } catch (e: unknown) {
                          const err = e as { message?: string };
                          setError(err?.message ?? "Submit failed");
                        } finally {
                          setLoading(false);
                        }
                      }}
                    >
                      {loading ? "Sending…" : "Send message"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-4 py-6">
      <dt className="pt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">{label}</dt>
      <dd className="col-span-2 whitespace-pre-line font-display text-xl leading-snug text-foreground">{children}</dd>
    </div>
  );
}
