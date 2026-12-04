"use client";

import { useState, type InputHTMLAttributes } from "react";
import { EyeIcon, EyeOffIcon } from "../ui/Icons";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "value"> & {
  value: string;
  onChange: (value: string) => void;
};

/**
 * A password field with an eye button at its end that shows what was typed
 * and hides it again. Each field has its own button; it starts hidden.
 */
export function PasswordInput({ value, onChange, className = "", ...rest }: Props) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        {...rest}
        type={shown ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`field field-password h-[46px] pl-3.5 pr-12 ${className}`}
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
        aria-pressed={shown}
        title={shown ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-[10px] text-muted transition-colors hover:text-gold"
      >
        {shown ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
      </button>
    </div>
  );
}
