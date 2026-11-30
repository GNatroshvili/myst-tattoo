import type { RefObject } from "react";
import { ApiError } from "./api";

/**
 * Sending several picked photos, one request each: shared by the tattoo and
 * the piercing upload forms.
 */

/** How sending a batch of photos went. */
export type Sent = {
  /** how many went up */
  sent: number;
  /** the photos that did not; they are what the file picker holds afterwards */
  left: File[];
  /** what to tell the person, one line per problem; "" when every photo went up */
  problem: string;
};

/** A refusal that is about the photo itself: the next one may still go up. */
const aboutThePhoto = (err: unknown) =>
  err instanceof ApiError && (err.code === "bad_photo" || err.code === "photo_too_large");

/**
 * Leaves exactly `files` picked in a file input. False where that cannot be
 * done: a browser too old to fill a picker from a script (the input is then
 * emptied), or an input that is no longer in the page.
 */
function keepPicked(input: HTMLInputElement | null, files: File[]) {
  if (!input) return false;
  try {
    const list = new DataTransfer();
    for (const file of files) list.items.add(file);
    input.files = list.files;
    return true;
  } catch {
    input.value = "";
    return false;
  }
}

/**
 * Sends the picked photos one request each, so one bad file does not lose the
 * rest: a photo the backend cannot take is named and skipped, and the others
 * still go up. Any other failure (no connection, a session that ran out, a
 * style or a place that no longer exists) would repeat for every photo after
 * it, so it ends the batch there.
 *
 * Once a photo has gone up, the picker is left holding only the ones that did
 * not. Pressing the button again therefore sends those, and never a photo
 * that is already on the site.
 */
export async function sendPicked(
  /** the file input the photos were picked in (looked at once the sending is over) */
  picker: RefObject<HTMLInputElement | null>,
  files: File[],
  send: (file: File) => Promise<unknown>,
  explain: (err: unknown) => string,
  /** told "2 / 5" as each photo starts */
  onProgress: (progress: string) => void
): Promise<Sent> {
  let sent = 0;
  let left: File[] = [];
  let stopped = false;
  const lines: string[] = [];

  for (const [i, file] of files.entries()) {
    onProgress(`${i + 1} / ${files.length}`);
    try {
      await send(file);
      sent += 1;
    } catch (err) {
      const text = explain(err);
      if (aboutThePhoto(err)) {
        left.push(file);
        lines.push(files.length > 1 ? `${file.name}: ${text}` : text);
        continue;
      }
      left.push(...files.slice(i));
      lines.push(text);
      stopped = true;
      break;
    }
  }

  // Nothing went up: the picker is as it was before the press, and stays so.
  if (sent > 0) {
    if (keepPicked(picker.current, left)) {
      if (stopped) lines.push(`ატვირთვა აქ შეწყდა. რაც ვერ აიტვირთა (${left.length} ფოტო), ისევ არჩეულია.`);
    } else {
      if (left.length > 0) {
        lines.push(`ეს ფოტოები თავიდან აირჩიე: ${left.map((file) => file.name).join(", ")}.`);
      }
      left = [];
    }
  }
  return { sent, left, problem: lines.join("\n") };
}
