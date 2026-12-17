"use client";

import { useActionState } from "react";
import { Check, Loader2 } from "lucide-react";
import { joinWaitlist, type WaitlistState } from "@/lib/waitlist/actions";
import { Field, FormError, fieldInput } from "./field";
import { MkButton } from "./mk-button";
import { cn } from "@/lib/utils";

const STAGES = ["Still studying", "Graduated, job hunting", "Switching careers", "Returning to work"];

/** Public waitlist form. Works signed-out: waitlist_signups allows anonymous insert via RLS. */
export function WaitlistForm() {
  const [state, action, pending] = useActionState<WaitlistState, FormData>(joinWaitlist, undefined);

  if (state?.ok) {
    return (
      <div className="rounded-[22px] bg-white p-8 text-center shadow-[0_0_0_1px_var(--color-line)]" role="status">
        <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-brand text-white">
          <Check className="size-5" strokeWidth={2.6} />
        </span>
        <h2 className="mt-5 text-[22px] font-semibold tracking-[-0.03em]">
          You&apos;re on the list{state.firstName ? `, ${state.firstName}` : ""}.
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-fg-2">We&apos;ll email you the moment early access opens.</p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-5 rounded-[22px] bg-white p-6 text-left shadow-[0_0_0_1px_var(--color-line),var(--shadow-soft)] sm:p-8">
      <input type="hidden" name="source" value="waitlist_page" />
      <Field id="name" label="Name" placeholder="Ada Lovelace" autoComplete="name" required />
      <Field id="email" label="Email" type="email" placeholder="you@example.com" autoComplete="email" required />
      <div className="grid gap-2">
        <label htmlFor="stage" className="text-[13.5px] font-medium">
          Where are you right now? <span className="font-normal text-fg-3">(optional)</span>
        </label>
        <select id="stage" name="stage" defaultValue="" className={cn(fieldInput, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%236e685f%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_16px_center] bg-no-repeat pr-10")}>
          <option value="">Choose one</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <FormError>{state?.error}</FormError>
      <MkButton type="submit" variant="brand" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        Join the waitlist
      </MkButton>
      <p className="text-center text-[12.5px] text-fg-3">We only email you about early access.</p>
    </form>
  );
}
