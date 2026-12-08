"use client";

import { useEffect, useState } from "react";
import { getSiteSettings, normalizeSettings, type SiteSettings } from "@/lib/site-settings";

let cache: Promise<SiteSettings> | null = null;

/** Client-side access to Admin → Settings, fetched once per page load. */
export function useSiteSettings(): SiteSettings {
  const [settings, setSettings] = useState<SiteSettings>(() => normalizeSettings(null));
  useEffect(() => {
    let alive = true;
    cache ??= getSiteSettings();
    cache.then((s) => {
      if (alive) setSettings(s);
    });
    return () => {
      alive = false;
    };
  }, []);
  return settings;
}
