"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import Image from "next/image";
import type { Photo } from "@/lib/types";
import { ChevronDownIcon } from "../ui/Icons";

/** Small building blocks shared by the admin panel's screens. */

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[18px] border border-cream/16 bg-surface p-5 sm:p-7 ${className}`}>
      {children}
    </section>
  );
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-[20px] font-medium leading-7 text-cream">{children}</h2>;
}

/**
 * Explanation under a field or a title. It is a paragraph, so it stands beside
 * a field's <label>, never inside it; with an `id`, the field can name it as
 * its description (aria-describedby).
 */
export function Hint({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <p id={id} className={`text-[13.5px] font-light leading-5 text-muted ${className}`}>
      {children}
    </p>
  );
}

/** A line saying what went wrong (red) or what was done (green). */
export function Notice({ kind, children }: { kind: "error" | "ok"; children: ReactNode }) {
  const look =
    kind === "error"
      ? "border-[#e0707a]/45 bg-[#e0707a]/10 text-[#f5b3b9]"
      : "border-[#7fc39a]/40 bg-[#7fc39a]/10 text-[#b5e3c6]";
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-[10px] border px-3.5 py-2.5 text-[14.5px] leading-5 ${look}`}>
      {children}
    </p>
  );
}

/** A drop-down in the form fields' look. Its wrapper is a span, so it may sit inside a <label>. */
export function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`relative block ${className}`}>
      <select {...props} className="field h-[46px] pl-3.5 pr-10 disabled:opacity-60">
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-4 top-[19px] h-2 w-[11px] text-cream" />
    </span>
  );
}

export const dangerButton =
  "btn btn-sm border border-[#e0707a]/55 text-[#f5b3b9] hover:border-[#e0707a] hover:bg-[#e0707a]/10 disabled:opacity-50";

/** How long the question stays once the keyboard is not on it, in milliseconds. */
const ASKS_FOR = 5000;

/**
 * Delete in two steps: the first click asks, the second one deletes.
 *
 * The question takes the delete button's place, so the keyboard is moved onto
 * it: it is read out, and "yes" is one Tab away. Asking goes away by itself a
 * few seconds after the keyboard has left the question, never from under it;
 * "no" and Escape close it at once. Closed that way, the keyboard goes back
 * to the delete button. Asked with the mouse, it goes away a few seconds
 * after it appeared, unless the keyboard is moved onto one of its buttons.
 */
export function ConfirmDelete({
  onConfirm,
  disabled,
  label = "წაშლა",
}: {
  onConfirm: () => void;
  disabled?: boolean;
  label?: string;
}) {
  const [asking, setAsking] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLSpanElement>(null);
  const questionId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** set when asking stops while the keyboard is on the question: it then returns to the delete button */
  const backToButton = useRef(false);
  /**
   * Whether the question was asked with a pointer (mouse, touch) rather than
   * Enter or Space. Moving the focus onto the question then does not stop the
   * wait: the person is not reading it with the keyboard.
   */
  const byPointer = useRef(false);

  /** Stops asking without deleting anything. */
  const cancel = useCallback(() => {
    backToButton.current = Boolean(question.current?.contains(document.activeElement));
    setAsking(false);
  }, []);

  /** Starts, or starts again, the wait after which asking goes away. */
  const wait = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(cancel, ASKS_FOR);
  }, [cancel]);

  useEffect(() => {
    if (!asking) {
      // the delete button is back in the page; nothing to do before the first question
      if (backToButton.current) button.current?.focus();
      backToButton.current = false;
      return;
    }
    wait();
    // arriving on the question stops the wait (see onFocus) for as long as the keyboard stays;
    // asked with the mouse, only arriving on one of its buttons does
    question.current?.focus();
    return () => clearTimeout(timer.current);
  }, [asking, wait]);

  if (!asking) {
    return (
      <button
        ref={button}
        type="button"
        disabled={disabled}
        onClick={(event) => {
          // a click from Enter or Space counts no presses (detail 0); a mouse or touch click does
          byPointer.current = event.detail > 0;
          setAsking(true);
        }}
        className={dangerButton}
      >
        {label}
      </button>
    );
  }
  return (
    <span
      ref={question}
      role="group"
      aria-labelledby={questionId}
      tabIndex={-1}
      onFocus={(event) => {
        if (!byPointer.current || event.target !== event.currentTarget) clearTimeout(timer.current);
      }}
      onBlur={(event) => {
        // to somewhere outside the question, not from one of its buttons to the other
        if (!event.currentTarget.contains(event.relatedTarget)) wait();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") cancel();
      }}
      className="inline-flex flex-wrap items-center gap-2 rounded-[10px]"
    >
      <span id={questionId} className="text-[14px] text-[#f5b3b9]">
        წავშალო?
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          // the delete button comes back disabled while the deleting runs: the keyboard is not sent there
          setAsking(false);
          onConfirm();
        }}
        className={dangerButton}
      >
        დიახ
      </button>
      <button type="button" onClick={cancel} className="btn btn-outline btn-sm">
        არა
      </button>
    </span>
  );
}

/** A stored photo filling its (positioned) parent. */
export function Thumb({ photo, size = "thumb" }: { photo: Photo; size?: "thumb" | "full" }) {
  return <Image src={photo[size]} alt="" fill unoptimized className="object-cover" draggable={false} />;
}

/** A temporary address for showing a photo that has been picked but not uploaded. */
export function usePreview(file: File | null) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    const address = URL.createObjectURL(file);
    // the address exists only now, so it has to be stored from inside the effect
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(address);
    return () => {
      URL.revokeObjectURL(address);
      setUrl(null);
    };
  }, [file]);

  return url;
}

/** What the file picker offers, and what the backend accepts. */
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp,image/avif";
