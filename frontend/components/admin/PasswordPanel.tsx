"use client";

import { useId, useState, type FormEvent } from "react";
import type { PanelProps } from "./AdminApp";
import { api, json } from "./api";
import { Card, CardTitle, Hint, Notice } from "./ui";

/** What a new password needs; the backend checks the same (utils/password.js). */
const RULES = [
  { label: "მინიმუმ 8 სიმბოლო", test: (p: string) => [...p].length >= 8 },
  { label: "მინიმუმ 1 დიდი ასო (A–Z)", test: (p: string) => /\p{Lu}/u.test(p) },
  { label: "მინიმუმ 1 პატარა ასო (a–z)", test: (p: string) => /\p{Ll}/u.test(p) },
  { label: "მინიმუმ 1 სიმბოლო (მაგ. ! @ # $ % _ -)", test: (p: string) => /[^\p{L}\p{N}\s]/u.test(p) },
];

/** One password field; `shown` shows what was typed. */
function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  shown,
  describedBy,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  shown: boolean;
  describedBy?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label mb-2">
        {label}
      </label>
      <input
        id={id}
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        required
        maxLength={200}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={describedBy}
        className="field h-[46px] px-3.5"
      />
    </div>
  );
}

/**
 * The admin password: type the current one and a new one twice. Every other
 * browser is signed out; this one stays in. A forgotten password is reset on
 * the server (DEPLOY.md, "Another host: automatic deploys").
 */
export function PasswordPanel({ explain }: PanelProps) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const rulesId = useId();

  const met = RULES.map((rule) => rule.test(password));
  const good = met.every(Boolean);
  const matches = password === repeat;

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setDone("");
    if (!good) return setError("ახალი პაროლი ყველა მოთხოვნას ჯერ არ აკმაყოფილებს.");
    if (!matches) return setError("ახალი პაროლი ორივე ველში ერთნაირად უნდა ეწეროს.");
    setBusy(true);
    try {
      await api("/auth/password", json("POST", { current, password }));
      setCurrent("");
      setPassword("");
      setRepeat("");
      setShown(false);
      setDone("პაროლი შეიცვალა. ამიერიდან ახალი პაროლით შედი; სხვა მოწყობილობებზე თავიდან შესვლა დაგჭირდება.");
    } catch (err) {
      setError(explain(err));
    }
    setBusy(false);
  }

  return (
    <Card>
      <CardTitle>პაროლის შეცვლა</CardTitle>
      <Hint className="mt-2">
        ახალი პაროლის შემდეგ სხვა ყველა მოწყობილობიდან ადმინ პანელიდან გამოხვალ; ამ ბრაუზერში დარჩები.
      </Hint>

      <form onSubmit={save} className="mt-4 flex max-w-[440px] flex-col gap-4">
        <PasswordField
          label="მიმდინარე პაროლი"
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
          shown={shown}
        />
        <PasswordField
          label="ახალი პაროლი"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          shown={shown}
          describedBy={rulesId}
        />
        <ul id={rulesId} className="-mt-1.5 flex flex-col gap-1 text-[14px] leading-5" aria-label="ახალი პაროლის მოთხოვნები">
          {RULES.map((rule, i) => (
            <li key={rule.label} className={met[i] ? "text-gold" : "text-muted"}>
              <span aria-hidden="true">{met[i] ? "✓" : "○"}</span> {rule.label}
              <span className="sr-only">{met[i] ? " — შესრულებულია" : " — ჯერ არა"}</span>
            </li>
          ))}
        </ul>
        <PasswordField
          label="ახალი პაროლი ხელახლა"
          value={repeat}
          onChange={setRepeat}
          autoComplete="new-password"
          shown={shown}
        />
        {repeat && !matches && <p className="-mt-2 text-[14px] leading-5 text-muted">პაროლები ერთმანეთს არ ემთხვევა.</p>}

        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-1 text-[14.5px] leading-5 text-cream">
          <input
            type="checkbox"
            checked={shown}
            onChange={(e) => setShown(e.target.checked)}
            className="h-[18px] w-[18px] shrink-0 accent-gold"
          />
          პაროლების ჩვენება
        </label>

        {error && <Notice kind="error">{error}</Notice>}
        {done && <Notice kind="ok">{done}</Notice>}

        <button
          type="submit"
          disabled={busy || !current || !good || !matches}
          className="btn btn-gold self-start disabled:opacity-60"
        >
          {busy ? "ინახება…" : "პაროლის შეცვლა"}
        </button>
      </form>
    </Card>
  );
}
