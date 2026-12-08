"use client";

import { useState } from "react";
import { Flag, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FieldLabel } from "@/components/site/page-intro";
import { HoneypotField } from "@/components/site/honeypot-field";
import { PHONE_RE, selectClass, taggedMessage } from "@/components/leads/lead-form-bits";
import { apiFetch, getApiErrorMessage } from "@/lib/api";

const REASONS = [
  "Already sold or rented",
  "Wrong price or details",
  "Photos do not match the property",
  "Suspected fake or duplicate listing",
  "Owner or agent asked for money upfront",
  "Something else",
];

/**
 * "Report this listing": sends a [REPORT]-tagged message through the public contact
 * endpoint, so it lands in Admin → Contact messages next to the other tagged leads.
 */
export function ReportListing({
  propertyId,
  propertyTitle,
  propertyUrl,
}: {
  propertyId: number;
  propertyTitle: string;
  propertyUrl: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const contactTrim = contact.trim();
  const isEmail = contactTrim.includes("@");
  const contactOk = !contactTrim || (isEmail ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactTrim) : PHONE_RE.test(contactTrim));

  async function submit() {
    setSending(true);
    setError(null);
    try {
      await apiFetch<{ ok: boolean }>("/api/public/contact", {
        body: {
          name: name.trim(),
          phone: contactTrim && !isEmail ? contactTrim : null,
          email: contactTrim && isEmail ? contactTrim : null,
          website,
          message: taggedMessage(
            "[REPORT]",
            [
              ["Listing", propertyTitle],
              ["Ref", String(propertyId).padStart(4, "0")],
              ["URL", propertyUrl],
              ["Reason", reason],
            ],
            details,
          ),
        },
      });
      setDone(true);
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, "Could not send the report. Please try again."));
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o && done) {
          setDone(false);
          setDetails("");
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground transition-colors hover:text-destructive"
        >
          <Flag className="size-3" strokeWidth={1.5} />
          Report this listing
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-none p-6 sm:max-w-md">
        {done ? (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-accent-soft">
              <CheckCircle2 className="size-7 text-primary" />
            </div>
            <DialogTitle className="text-[1.5rem] font-normal">Thank you</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Our team will review this listing. If it breaks our rules it will be taken down.
            </DialogDescription>
          </div>
        ) : (
          <>
            <DialogHeader>
              <p className="eyebrow">Listing ref. {String(propertyId).padStart(4, "0")}</p>
              <DialogTitle className="text-[1.6rem] font-normal leading-tight">
                Report this <em className="font-light text-primary">listing</em>
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                Tell us what is wrong. Reports go straight to our team, not to the seller.
              </DialogDescription>
            </DialogHeader>

            <div className="relative space-y-4">
              <HoneypotField value={website} onChange={setWebsite} />
              {error && (
                <div role="alert" className="border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <label className="block">
                <FieldLabel>Reason *</FieldLabel>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className={selectClass}>
                  {REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <FieldLabel>Details</FieldLabel>
                <Textarea rows={3} value={details} maxLength={1500} onChange={(e) => setDetails(e.target.value)} placeholder="What did you notice?" />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <FieldLabel>Your name *</FieldLabel>
                  <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </label>
                <label className="block">
                  <FieldLabel>Phone or email</FieldLabel>
                  <Input value={contact} maxLength={160} onChange={(e) => setContact(e.target.value)} placeholder="Optional" />
                </label>
              </div>
              {!contactOk && <p className="text-xs text-destructive">Enter a valid phone number or email.</p>}
              <button
                type="button"
                onClick={submit}
                disabled={sending || !name.trim() || !contactOk}
                className="btn-lux w-full disabled:pointer-events-none disabled:opacity-40"
              >
                {sending ? "Sending…" : "Send report"}
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
