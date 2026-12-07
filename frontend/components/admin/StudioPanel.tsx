"use client";

import { useState, type FormEvent } from "react";
import { postDate } from "@/lib/blog";
import { phoneDisplay, site } from "@/lib/site";
import type { Studio } from "@/lib/types";
import type { PanelProps } from "./AdminApp";
import { api, json } from "./api";
import { Card, CardTitle, Hint, Notice } from "./ui";

type Outcome = { kind: "error" | "ok"; text: string };

/**
 * Tells the site to drop the number it keeps (app/admin/refresh), so the next
 * page load shows the one just saved. Says whether that worked: when it did
 * not, the pages pick the new number up by themselves a few minutes later.
 */
async function refreshSite() {
  try {
    return (await fetch("/admin/refresh", { method: "POST", credentials: "same-origin" })).ok;
  } catch {
    return false;
  }
}

type FormProps = Pick<PanelProps, "reload" | "explain"> & {
  studio: Studio;
  /** how the last save went; the panel keeps it while the form is filled in afresh */
  outcome: Outcome | null;
  onOutcome: (outcome: Outcome | null) => void;
};

/** The number's field. It opens with the number the site uses now, so there is something to change. */
function StudioForm({ studio, reload, explain, outcome, onOutcome }: FormProps) {
  const [phone, setPhone] = useState(studio.phone ? phoneDisplay(studio.phone) : site.phoneDisplay);
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    onOutcome(null);
    try {
      const saved = await api<Studio>("/studio", json("PUT", { phone }));
      const shown = await refreshSite();
      await reload();
      const now = saved.phone
        ? `სტუდიის ნომერი ახლა არის ${phoneDisplay(saved.phone)}.`
        : `ნომერი წაიშალა: საიტი ისევ ჩაშენებულ ნომერს იყენებს (${site.phoneDisplay}).`;
      onOutcome({
        kind: "ok",
        text: shown
          ? `${now} საიტზე უკვე ჩანს.`
          : `${now} შენახულია, მაგრამ საიტის განახლება ვერ მოხერხდა: ახალი ნომერი საიტზე რამდენიმე წუთში გამოჩნდება.`,
      });
    } catch (err) {
      onOutcome({ kind: "error", text: explain(err) });
      // only here: after a save the re-read has put a fresh form in this one's place
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-5 flex flex-col gap-5">
      <div>
        <label>
          <span className="field-label mb-2">ტელეფონის ნომერი (WhatsApp)</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="off"
            maxLength={40}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="მაგ.: 599 12 34 56 ან +995 599 12 34 56"
            className="field h-[46px] max-w-[420px] px-3.5"
          />
        </label>
        <Hint className="mt-2">
          ნომერი WhatsApp-ზე უნდა იყოს რეგისტრირებული. თუ ველს ცარიელს დატოვებ და შეინახავ, საიტი
          ჩაშენებულ ნომერს დაუბრუნდება ({site.phoneDisplay}).
        </Hint>
      </div>

      {outcome && <Notice kind={outcome.kind}>{outcome.text}</Notice>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="btn btn-gold disabled:opacity-60">
          {busy ? "ინახება…" : "შენახვა"}
        </button>
      </div>
    </form>
  );
}

/**
 * The studio's phone number. The site carries one (lib/site.ts) and uses it
 * until another is saved here; the saved one then takes its place on every
 * page (lib/studio.ts).
 */
export function StudioPanel({ studio, reload, explain }: PanelProps) {
  const [saved, setSaved] = useState<Outcome | null>(null);

  return (
    <Card>
      <CardTitle>სტუდიის ტელეფონის ნომერი</CardTitle>
      <Hint className="mt-2">
        {studio.phone
          ? `საიტზე ახლა ეს ნომერია: ${phoneDisplay(studio.phone)}${
              studio.updatedAt ? ` (ბოლოს შეიცვალა: ${postDate(studio.updatedAt, "ka")})` : ""
            }.`
          : `საიტზე ახლა ჩაშენებული ნომერია: ${site.phoneDisplay}. თუ სტუდიის ნომერი შეიცვალა, ჩაწერე ახალი და შეინახე.`}{" "}
        ამ ნომერზე იხსნება საიტის WhatsApp-ის ყველა ღილაკი, ჯავშნის ფორმა და კურსზე ჩაწერის ფორმა, ის
        ჩანს ყველა გვერდის ბოლოში და მას ხედავენ საძიებო სისტემებიც. გამონაკლისია არტისტი, რომელსაც
        „არტისტები“ ჩანართში საკუთარი ნომერი აქვს მითითებული: მასთან ჯავშანი მის ნომერზე მიდის.
      </Hint>

      <StudioForm
        // filled in afresh whenever the saved number changes
        key={`${studio.phone}|${studio.updatedAt ?? ""}`}
        studio={studio}
        reload={reload}
        explain={explain}
        outcome={saved}
        onOutcome={setSaved}
      />
    </Card>
  );
}
