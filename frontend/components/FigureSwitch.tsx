"use client";

import { figureSexes, useFigureSex, type FigureSex } from "@/lib/figure-sex";

type Props = {
  /** what the two buttons choose, for a screen reader */
  label: string;
  /** the buttons' words */
  names: Record<FigureSex, string>;
  className?: string;
};

/**
 * The man or the woman: which of the two 3D figures is shown. The choice is
 * the visitor's for the whole site (lib/figure-sex.ts), so the component that
 * draws the figure reads it with `useFigureSex` too.
 */
export function FigureSwitch({ label, names, className = "" }: Props) {
  const [sex, setSex] = useFigureSex();
  return (
    <div role="group" aria-label={label} className={`flex rounded-full border border-cream/28 p-[3px] ${className}`}>
      {figureSexes.map((one) => (
        <button
          key={one}
          type="button"
          aria-pressed={one === sex}
          onClick={() => setSex(one)}
          className={`h-8 rounded-full px-3.5 text-[13.5px] leading-none transition-colors ${
            one === sex ? "bg-gold text-on-gold" : "text-cream hover:text-gold"
          }`}
        >
          {names[one]}
        </button>
      ))}
    </div>
  );
}
