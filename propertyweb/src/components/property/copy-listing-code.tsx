"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

/** Small listing reference (e.g. RR-2026-0042) with a copy-to-clipboard button. */
export function CopyListingCode({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked (http, permissions); the code stays selectable.
    }
  }

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="select-all font-mono tracking-[0.12em]">{code}</span>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center text-current opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold"
        aria-label={copied ? "Listing code copied" : `Copy listing code ${code}`}
        title={copied ? "Copied" : "Copy code"}
      >
        {copied ? <Check className="size-3.5" strokeWidth={1.75} /> : <Copy className="size-3.5" strokeWidth={1.5} />}
      </button>
      <span aria-live="polite" className="sr-only">{copied ? "Copied" : ""}</span>
    </span>
  );
}
