"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type {
  AboutSection,
  Artist,
  BlogPost,
  BlogTopic,
  Course,
  Faq,
  Piercing,
  PiercingZone,
  PrivacyPolicy,
  SavedPainZone,
  Stat,
  Studio,
  Style,
  Tattoo,
} from "@/lib/types";
import { AboutPanel } from "./AboutPanel";
import { ApiError, api, errorText, isSignedOut } from "./api";
import { ArtistsPanel } from "./ArtistsPanel";
import { BlogPanel } from "./BlogPanel";
import { CoursePanel } from "./CoursePanel";
import { FaqPanel } from "./FaqPanel";
import { LoginForm } from "./LoginForm";
import { PainPanel } from "./PainPanel";
import { PiercingPanel } from "./PiercingPanel";
import { PrivacyPanel } from "./PrivacyPanel";
import { StatsPanel } from "./StatsPanel";
import { StudioPanel } from "./StudioPanel";
import { PasswordPanel } from "./PasswordPanel";
import { StylesPanel } from "./StylesPanel";
import { TattoosPanel } from "./TattoosPanel";
import { Notice } from "./ui";

/** Everything the panel shows, as the backend has it right now. */
export type AdminData = {
  artists: Artist[];
  tattoos: Tattoo[];
  /** piercing photos */
  piercings: Piercing[];
  /** piercing zones, each with its places and prices */
  zones: PiercingZone[];
  /** the pain map's zones that were changed here; the others are as the site carries them */
  painZones: SavedPainZone[];
  styles: Style[];
  /** blog articles, newest first */
  posts: BlogPost[];
  /** blog topics, each with how many articles it has */
  topics: BlogTopic[];
  /** the tattoo course; null while none is posted */
  course: Course | null;
  /** the /about page's sections, in the order the site shows them */
  about: AboutSection[];
  /** the figures the home page shows about the studio, in the order the site shows them */
  stats: Stat[];
  /** the home page's frequently asked questions, in the order the site shows them */
  faqs: Faq[];
  /** the privacy policy's text; null while the site shows its standard one */
  privacy: PrivacyPolicy | null;
  /** the studio's phone number as saved here; its `phone` is "" while the site uses the number it carries */
  studio: Studio;
};

/** What every screen gets: the data, a way to re-read it, and error handling. */
export type PanelProps = AdminData & {
  /** re-reads everything from the backend after a change */
  reload: () => Promise<void>;
  /** turns a failure into a message; a lapsed session also brings up the sign-in form, over the panel */
  explain: (err: unknown) => string;
};

/** For the records there is one of at most: "not found" means there is none, anything else is a failure. */
function missing(err: unknown) {
  if (err instanceof ApiError && err.status === 404) return null;
  throw err;
}

/** The panel's sections, in the order of their tabs. */
const tabs = [
  { key: "artists", label: "არტისტები", Panel: ArtistsPanel },
  { key: "tattoos", label: "ტატუები", Panel: TattoosPanel },
  { key: "piercings", label: "პირსინგი", Panel: PiercingPanel },
  { key: "painZones", label: "ტკივილის რუკა", Panel: PainPanel },
  { key: "styles", label: "სტილები", Panel: StylesPanel },
  { key: "posts", label: "ბლოგი", Panel: BlogPanel },
  { key: "course", label: "კურსი", Panel: CoursePanel },
  { key: "about", label: "ჩვენ შესახებ", Panel: AboutPanel },
  { key: "stats", label: "მიღწევები", Panel: StatsPanel },
  { key: "faqs", label: "კითხვები", Panel: FaqPanel },
  { key: "studio", label: "კონტაქტი", Panel: StudioPanel },
  { key: "privacy", label: "კონფიდენციალურობა", Panel: PrivacyPanel },
  { key: "password", label: "პაროლი", Panel: PasswordPanel },
] as const;
type Tab = (typeof tabs)[number]["key"];

export function AdminApp() {
  /**
   * Whether this browser holds an admin session; "checking" until the backend
   * answers. "expired" is a session that ran out under the open panel: a
   * change was refused. The panel then stays as it is and the sign-in form
   * stands over it, so nothing typed into its forms is lost.
   */
  const [session, setSession] = useState<"checking" | "in" | "expired" | "out">("checking");
  const [tab, setTab] = useState<Tab>("artists");
  /**
   * The sections opened so far. Once opened, a section stays in the page,
   * hidden while another one is shown, so what was typed or picked in it is
   * still there on coming back.
   */
  const [opened, setOpened] = useState<readonly Tab[]>(["artists"]);
  const [data, setData] = useState<AdminData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [signOutError, setSignOutError] = useState("");

  /**
   * Where in the panel the keyboard was last: it goes back there once the
   * sign-in form that stood over the panel is gone. Kept as focus moves, not
   * read when the session runs out, because by then the button that was
   * pressed is switched off ("saving…") and a browser no longer counts it as
   * the focused element.
   */
  const lastFocus = useRef<HTMLElement | null>(null);

  const explain = useCallback((err: unknown) => {
    // only from "in": a refusal that arrives after signing out changes nothing
    if (isSignedOut(err)) setSession((now) => (now === "in" ? "expired" : now));
    return errorText(err);
  }, []);

  /**
   * Reads are numbered in the order they start, and `shown` is the number of
   * the one on screen. Two changes made close together each end in a read,
   * and the answers can come back in the other order: the older one must not
   * replace the newer.
   */
  const started = useRef(0);
  const shown = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++started.current;
    try {
      const [artists, tattoos, piercings, zones, painZones, styles, posts, topics, course, about, stats, faqs, privacy, studio] =
        await Promise.all([
          api<Artist[]>("/artists"),
          api<Tattoo[]>("/tattoos"),
          api<Piercing[]>("/piercings"),
          api<PiercingZone[]>("/piercing/zones"),
          api<SavedPainZone[]>("/pain-zones"),
          api<Style[]>("/styles"),
          api<BlogPost[]>("/blog/posts"),
          api<BlogTopic[]>("/blog/topics"),
          // "not found" is an answer here: no course has been posted
          api<Course>("/course").catch(missing),
          api<AboutSection[]>("/about/sections"),
          api<Stat[]>("/stats"),
          api<Faq[]>("/faqs"),
          // and here: no text has been saved, the site shows its standard one
          api<PrivacyPolicy>("/privacy").catch(missing),
          // and here: a backend older than this setting has no number to give
          api<Studio>("/studio").catch(missing),
        ]);
      // A read that started later is already on screen. It began after the
      // change this one was made for, so it has that change too: this answer
      // is dropped and whoever waited for it carries on with the newer data.
      if (mine < shown.current) return;
      shown.current = mine;
      const kept = { artists, tattoos, piercings, zones, painZones, styles, posts, topics, course, about, stats, faqs, privacy }; // prettier-ignore
      setData({ ...kept, studio: studio ?? { phone: "", updatedAt: null } });
      setLoadError("");
    } catch (err) {
      if (mine < shown.current) return;
      shown.current = mine;
      setLoadError(errorText(err));
    }
  }, []);

  // on arrival: is this browser signed in? If so, read the data straight away.
  useEffect(() => {
    api<{ admin: boolean }>("/auth/me")
      .then(({ admin }) => {
        setSession(admin ? "in" : "out");
        if (admin) return reload();
      })
      .catch((err) => {
        setLoadError(errorText(err));
        setSession("out");
      });
  }, [reload]);

  // Back in the panel after the sign-in form stood over it: the keyboard returns to where it was.
  // (On arrival there is nothing to return to; after signing out, the old panel's elements are gone.)
  const wasExpired = useRef(false);
  useEffect(() => {
    if (session === "in" && wasExpired.current && lastFocus.current?.isConnected) lastFocus.current.focus();
    wasExpired.current = session === "expired";
  }, [session]);

  /**
   * Set while a sign-out request is on its way. A second press (a double
   * click) is ignored then: two requests could answer differently, and a late
   * failure would report "still signed in" after the other one signed out.
   */
  const signingOut = useRef(false);

  async function signOut() {
    if (signingOut.current) return;
    signingOut.current = true;
    setSignOutError("");
    try {
      await api("/auth/logout", { method: "POST" });
    } catch (err) {
      // Only the backend's answer removes the session's cookie (the page cannot
      // reach it). Showing the sign-in form anyway would look signed out while
      // the next visit to this address opens the panel again.
      setSignOutError(`გასვლა ვერ მოხერხდა: ამ ბრაუზერში ისევ შესული ხარ. ${errorText(err)}`);
      return;
    } finally {
      signingOut.current = false;
    }
    // a read still on its way must not bring the data back
    shown.current = ++started.current;
    setData(null);
    setSession("out");
  }

  function openTab(key: Tab) {
    setTab(key);
    setOpened((list) => (list.includes(key) ? list : [...list, key]));
  }

  if (session === "checking") {
    return <p className="px-6 py-24 text-center text-muted">იტვირთება…</p>;
  }
  if (session === "out") {
    return (
      <LoginForm
        notice={loadError}
        onSignedIn={() => {
          setLoadError("");
          // a new session: nothing said about the last one still applies
          setSignOutError("");
          // signing out emptied the panel: its sections are opened afresh, one at a time
          setOpened([tab]);
          setSession("in");
          void reload();
        }}
      />
    );
  }

  const expired = session === "expired";

  return (
    <>
      {expired && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="სესია ამოიწურა"
          onKeyDown={(event) => {
            if (event.key === "Escape") setSession("in");
          }}
          className="fixed inset-0 z-50 overflow-y-auto bg-ink"
        >
          {/* No re-read after this sign-in: the data is on screen already, and a
              re-read could fill a form in afresh, over what was typed in it. */}
          <LoginForm
            notice="სესია ამოიწურა. შედი თავიდან: რაც ჩაწერე, ადგილზე დაგხვდება."
            onSignedIn={() => setSession("in")}
            onBack={() => setSession("in")}
          />
        </div>
      )}

      {/* The same element with or without the sign-in form over it, so React
          keeps every form in it as it is. Under the form it is inert: out of
          reach of the keyboard, the pointer and screen readers. */}
      <div
        inert={expired}
        onFocus={(event) => {
          if (event.target instanceof HTMLElement) lastFocus.current = event.target;
        }}
        className="mx-auto w-full max-w-[1100px] px-5 pb-20 sm:px-8"
      >
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-cream/16 py-5">
          <div>
            <p className="eyebrow uppercase">Myst Tattoo Studio</p>
            <h1 className="mt-1 text-[24px] font-medium leading-8 text-cream">ადმინ პანელი</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/ka" target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              საიტის ნახვა
            </Link>
            <button type="button" onClick={signOut} className="btn btn-outline btn-sm">
              გასვლა
            </button>
          </div>
        </header>

        <nav aria-label="სექციები" className="flex flex-wrap gap-2.5 py-5">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-current={tab === key ? "page" : undefined}
              onClick={() => openTab(key)}
              className={`h-11 rounded-full border px-5 text-[15px] transition-colors ${
                tab === key ? "border-gold text-gold" : "border-cream/28 text-cream hover:border-cream/60"
              }`}
            >
              {label}
              {/* how many there are; the course, the studio's number and the policy are one thing each, the
                  pain map always has the same zones, the password is no data */}
              {data && key !== "painZones" && key !== "course" && key !== "studio" && key !== "privacy" && key !== "password" && (
                <span className="ml-2 text-muted">{data[key].length}</span>
              )}
            </button>
          ))}
        </nav>

        {signOutError && (
          <div className="mb-5">
            <Notice kind="error">{signOutError}</Notice>
          </div>
        )}
        {loadError && (
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-[1_1_280px]">
              <Notice kind="error">{loadError}</Notice>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoadError("");
                void reload();
              }}
              className="btn btn-outline btn-sm"
            >
              თავიდან ცდა
            </button>
          </div>
        )}
        {!data && !loadError && <p className="py-16 text-center text-muted">იტვირთება…</p>}

        {/* Hidden with the plain attribute, not unmounted and not React's
            <Activity>: a hidden section keeps its state and its effects (the
            previews of picked photos stay valid), and an upload under way in
            it carries on. */}
        {data &&
          tabs.map(
            ({ key, Panel }) =>
              opened.includes(key) && (
                <div key={key} hidden={tab !== key}>
                  <Panel {...data} reload={reload} explain={explain} />
                </div>
              )
          )}
      </div>
    </>
  );
}
