"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch, getApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/use-access-token";
import { trackEvent } from "@/lib/track";
import { useSiteSettings } from "@/lib/use-site-settings";
import { buildWhatsAppURL } from "@/lib/whatsapp";
import { ReportListing } from "@/components/property/report-listing";
import { Heart, Share2, Copy, Check, MessageCircle } from "lucide-react";

const noopSubscribe = () => () => {};

async function fetchSavedState(propertyId: number, loggedIn: boolean): Promise<boolean> {
  if (!loggedIn) return false;
  try {
    const r = await apiFetch<{ saved: boolean }>(
      `/api/account/saved/check?propertyId=${propertyId}`,
    );
    return Boolean(r.saved);
  } catch {
    return false;
  }
}

export function PropertyDetailActions({
  propertyId,
  initialSaved,
  shareTitle,
  shareUrl,
}: {
  propertyId: number;
  initialSaved: boolean;
  shareTitle: string;
  shareUrl: string;
}) {
  const settings = useSiteSettings();
  const { user, loading: authLoading } = useAuth();
  const loggedIn = !!user;
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // Native share sheet (mostly phones). Detected after mount so SSR markup stays stable.
  const canNativeShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  useEffect(() => {
    // State is set in the promise callback, not synchronously in the effect.
    void fetchSavedState(propertyId, loggedIn).then(setSaved);
  }, [propertyId, loggedIn]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setMsg("Link copied to your clipboard.");
      trackEvent("share", { method: "copy_link", item_id: String(propertyId) });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", shareUrl);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: shareTitle, text: `${shareTitle} on RohanReality`, url: shareUrl });
      trackEvent("share", { method: "native", item_id: String(propertyId) });
    } catch (e: unknown) {
      // Closing the share sheet is not an error; anything else falls back to copying the link.
      if ((e as { name?: string })?.name !== "AbortError") await copyLink();
    }
  }

  function shareWhatsApp() {
    trackEvent("share", { method: "whatsapp", item_id: String(propertyId) });
    const text = `Check out this property: ${shareTitle}\n${shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener",
    );
  }

  return (
    <div className="mt-3 space-y-2">
      {msg && (
        <div role="status" aria-live="polite" className="text-xs text-muted-foreground">
          {msg}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {/* Save / unsave */}
        <Button
          variant={saved ? "default" : "secondary"}
          size="sm"
          className="gap-2"
          disabled={loading || authLoading}
          onClick={async () => {
            if (!loggedIn) {
              // Full navigation on purpose (same as before): the login page reads ?next on load.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.href = `/login?next=${encodeURIComponent(shareUrl)}`;
              return;
            }
            setLoading(true);
            setMsg(null);
            try {
              if (saved) {
                await apiFetch(`/api/account/saved/${propertyId}`, { method: "DELETE" });
                setSaved(false);
                setMsg("Removed from saved.");
              } else {
                await apiFetch(`/api/account/saved/${propertyId}`, { method: "POST" });
                setSaved(true);
                setMsg("Saved to your list.");
                trackEvent("add_to_wishlist", { item_id: String(propertyId), item_name: shareTitle });
              }
            } catch (e: unknown) {
              setMsg(getApiErrorMessage(e, "Could not update saved list."));
            } finally {
              setLoading(false);
            }
          }}
        >
          <Heart className={`size-4 ${saved ? "fill-current" : ""}`} />
          {saved ? "Saved" : "Save"}
        </Button>

        {/* Share: native share sheet where supported, else WhatsApp + Copy link menu */}
        {canNativeShare ? (
          <Button variant="outline" size="sm" className="gap-2" onClick={nativeShare}>
            <Share2 className="size-4" />
            Share
          </Button>
        ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Share2 className="size-4" />
              Share
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={shareWhatsApp} className="gap-2 cursor-pointer">
              <MessageCircle className="size-4 text-primary" />
              Share on WhatsApp
            </DropdownMenuItem>
            <DropdownMenuItem onClick={copyLink} className="gap-2 cursor-pointer">
              {copied ? (
                <Check className="size-4 text-primary" />
              ) : (
                <Copy className="size-4" />
              )}
              {copied ? "Copied!" : "Copy link"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        )}

        {/* WhatsApp enquiry — direct CTA, always visible */}
        <Button
          variant="outline"
          size="sm"
          className="gap-2 border-gold/40 text-primary hover:bg-accent-soft"
          onClick={() => {
            trackEvent("whatsapp_click", { page_path: window.location.pathname, item_id: String(propertyId) });
            const text = `Hi, I'm interested in "${shareTitle}". Can you share more details?\n\n${shareUrl}`;
            // Message the business directly; only fall back to the contact picker if no number is set.
            window.open(
              settings.whatsapp ? buildWhatsAppURL(settings.whatsapp, text) : `https://wa.me/?text=${encodeURIComponent(text)}`,
              "_blank",
              "noopener",
            );
          }}
        >
          <MessageCircle className="size-4" />
          WhatsApp
        </Button>
      </div>
      <div className="flex justify-end">
        <ReportListing propertyId={propertyId} propertyTitle={shareTitle} propertyUrl={shareUrl} />
      </div>
    </div>
  );
}
