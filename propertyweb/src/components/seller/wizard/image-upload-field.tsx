"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiUploadSellerFile, getApiErrorMessage, mediaAbsoluteUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

export type ImageUploadLabels = {
  add: string;
  uploading: string;
  empty: string;
  /** Alt text for the nth image (1-based). */
  alt: (n: number) => string;
  /** Accessible name of the remove button for the nth image. */
  remove: (n: number) => string;
  /** Shown when the limit is reached. */
  limit?: string;
  /** Badge on the first image, e.g. "Cover". */
  firstBadge?: string;
  uploadFailed: string;
};

/**
 * Uploads images to POST /api/seller/uploads (multipart field `file`) and keeps the
 * returned `/uploads/...` urls. Nothing is attached here: the caller sends the urls
 * (attach endpoint after create, or the floorPlanUrls field in the body).
 */
export function ImageUploadField({
  name,
  token,
  urls,
  onChange,
  max,
  labels,
  disabled,
  describedBy,
}: {
  name: string;
  token: string | null;
  urls: string[];
  onChange: (urls: string[]) => void;
  max: number;
  labels: ImageUploadLabels;
  disabled?: boolean;
  describedBy?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const full = urls.length >= max;
  const blocked = disabled || !token || uploading || full;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          id={`pp-${name}`}
          type="file"
          accept="image/*"
          multiple={max > 1}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          disabled={blocked}
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (!token || !files.length || disabled) return;
            const room = Math.max(0, max - urls.length);
            const batch = files.slice(0, room);
            setError(files.length > room && labels.limit ? labels.limit : null);
            if (!batch.length) return;
            setUploading(true);
            const uploaded: string[] = [];
            try {
              for (const file of batch) {
                const { url } = await apiUploadSellerFile(token, file);
                uploaded.push(url);
              }
            } catch (err: unknown) {
              setError(getApiErrorMessage(err, labels.uploadFailed));
            } finally {
              // Keep whatever made it before a failure.
              if (uploaded.length) onChange([...urls, ...uploaded].slice(0, max));
              setUploading(false);
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={blocked}
          aria-describedby={describedBy}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? labels.uploading : labels.add}
        </Button>
        <span className="text-xs text-muted-foreground" aria-hidden="true">
          {urls.length} / {max}
        </span>
      </div>

      <div aria-live="polite" className="contents">
        {error ? (
          <div role="alert" className="rounded-sm border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
            {error}
          </div>
        ) : null}
        {full && labels.limit ? <p className="text-xs text-muted-foreground">{labels.limit}</p> : null}
      </div>

      {urls.length ? (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {urls.map((u, i) => (
            <li key={u} className="relative aspect-4/3 overflow-hidden rounded-sm border bg-muted/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaAbsoluteUrl(u)} alt={labels.alt(i + 1)} className="size-full object-cover" />
              {i === 0 && labels.firstBadge ? (
                <span className="absolute bottom-1 left-1 rounded-sm bg-ink/85 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory">
                  {labels.firstBadge}
                </span>
              ) : null}
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => onChange(urls.filter((x) => x !== u))}
                aria-label={labels.remove(i + 1)}
                className={cn(
                  "absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-ink/80 text-ivory transition-colors",
                  "hover:bg-ink focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none disabled:opacity-50"
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-sm border border-dashed bg-muted/20 px-3 py-6 text-center text-xs text-muted-foreground">
          {labels.empty}
        </div>
      )}
    </div>
  );
}
