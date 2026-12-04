"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { measurementId, onConsentChange, readConsent, saveConsent, startAnalytics } from "@/lib/analytics";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

/** The choice as the page is first drawn on the server: not known there, so nothing is shown. */
const ON_SERVER = "unknown" as const;

/**
 * Google Analytics, with the visitor's consent (lib/analytics.ts). Until they
 * choose, a small banner at the bottom of the screen asks; "Allow" starts
 * analytics, "Decline" keeps it off. The choice is kept in the browser, and
 * "Cookie settings" in the footer (ConsentSettings) asks again.
 *
 * Only on the site's own pages: the admin panel has a layout of its own and
 * is never counted.
 */
export function Analytics({ lang, t }: { lang: Locale; t: Dictionary["consent"] }) {
  const consent = useSyncExternalStore(onConsentChange, readConsent, () => ON_SERVER);

  useEffect(() => {
    if (consent === "granted" && measurementId) startAnalytics(measurementId);
  }, [consent]);

  if (!measurementId || consent !== null) return null;

  return (
    <section
      aria-label={t.aria}
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-[620px] rounded-[16px] border border-cream/14 bg-ink/95 p-5 shadow-[0_14px_40px_rgba(0,0,0,0.55)] backdrop-blur-md sm:inset-x-5 sm:bottom-5"
    >
      <p className="text-[15px] font-light leading-[22px] text-body">
        {t.text}{" "}
        <Link href={localePath(lang, "/privacy")} className="text-cream underline underline-offset-4 hover:text-gold">
          {t.privacy}
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => saveConsent("granted")} className="btn btn-gold btn-sm">
          {t.accept}
        </button>
        <button type="button" onClick={() => saveConsent("denied")} className="btn btn-outline btn-sm">
          {t.decline}
        </button>
      </div>
    </section>
  );
}

/** "Cookie settings" in the footer: forgets the choice, so the banner asks again. */
export function ConsentSettings({ label, className }: { label: string; className?: string }) {
  if (!measurementId) return null;
  return (
    <button type="button" onClick={() => saveConsent(null)} className={className}>
      {label}
    </button>
  );
}
