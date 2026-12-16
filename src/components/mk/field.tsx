import * as React from "react";
import { cn } from "@/lib/utils";

export const fieldInput =
  "h-12 w-full rounded-xl bg-white px-4 text-[15px] text-fg shadow-[0_0_0_1px_var(--color-line-2),0_1px_2px_rgb(23_21_18/0.04)] outline-none transition-shadow placeholder:text-fg-3 focus:shadow-[0_0_0_1.5px_var(--color-brand),0_0_0_5px_rgb(91_61_245/0.14)] disabled:opacity-60";

export function Field({
  id,
  label,
  hint,
  className,
  ...props
}: { id: string; label: string; hint?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[13.5px] font-medium text-fg">
          {label}
        </label>
        {hint}
      </div>
      <input id={id} name={props.name ?? id} className={cn(fieldInput, className)} {...props} />
    </div>
  );
}

export function FormError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-rose px-4 py-3 text-[14px] leading-snug text-[#8a1c3c]">
      {children}
    </p>
  );
}

export function FormNotice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-brand-soft px-4 py-3 text-[14px] leading-snug text-brand-2">{children}</p>;
}
