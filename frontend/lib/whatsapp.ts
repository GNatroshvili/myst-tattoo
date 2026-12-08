import { site } from "./site";
import type { DayOption } from "./dates";

export type IdeaPayload = {
  name: string;
  service: string;
  idea?: string;
  /** where on the body, when it was picked on the 3D figure */
  placement?: string | null;
  /** the picked days, earliest first; none is fine */
  days?: DayOption[];
  time?: string | null;
  /** the artist the visitor is booking with, when they came from that artist's card or profile */
  artist?: string | null;
};

/** One template per line of the message; `{placeholders}` are filled in. */
export type MessageTemplates = {
  greeting: string;
  artist: string;
  name: string;
  idea: string;
  placement: string;
  day: string;
  /** used instead of `day` when several days are picked */
  days: string;
  time: string;
};

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");

/** Builds the pre-filled text that opens in WhatsApp, in the page's language. */
export function buildWhatsAppMessage(p: IdeaPayload, t: MessageTemplates) {
  const lines = [fill(t.greeting, { service: p.service })];
  if (p.artist) lines.push(fill(t.artist, { artist: p.artist }));
  lines.push(fill(t.name, { name: p.name.trim() || "-" }));
  if (p.idea?.trim()) lines.push(fill(t.idea, { idea: p.idea.trim() }));
  if (p.placement) lines.push(fill(t.placement, { placement: p.placement }));
  const days = p.days ?? [];
  if (days.length === 1) lines.push(fill(t.day, { day: days[0].long }));
  // the long forms have commas of their own, so the days are set apart by semicolons
  if (days.length > 1) lines.push(fill(t.days, { days: days.map((day) => day.long).join("; ") }));
  if (p.time) lines.push(fill(t.time, { time: p.time }));
  return lines.join("\n");
}

/** One template per line of the course sign-up message. */
export type CourseMessageTemplates = {
  greeting: string;
  name: string;
  note: string;
};

/** The pre-filled text of a course sign-up: which course, who is asking, and their question if any. */
export function buildCourseMessage(
  p: { course: string; name: string; note?: string },
  t: CourseMessageTemplates
) {
  const lines = [fill(t.greeting, { course: p.course }), fill(t.name, { name: p.name.trim() || "-" })];
  if (p.note?.trim()) lines.push(fill(t.note, { note: p.note.trim() }));
  return lines.join("\n");
}

/**
 * The address that opens a WhatsApp chat, with `message` typed in. It is the
 * studio's chat, unless `number` names another: the artist's own, for a
 * booking made with them (digits with the country code; anything else in it
 * is dropped). An empty `number` is the studio's.
 */
export function whatsappUrl(message?: string, number?: string | null) {
  const base = `https://wa.me/${number?.replace(/\D/g, "") || site.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
