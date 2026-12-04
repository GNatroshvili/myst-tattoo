import { XIcon } from "./ui/Icons";

/** "Clear filters": shown beside a gallery's filters while one is set. */
export function ClearFilters({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-[15px] text-cream/80 underline-offset-4 transition-colors hover:text-gold hover:underline"
    >
      <XIcon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
