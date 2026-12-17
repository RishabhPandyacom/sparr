"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signUp, type AuthResult } from "@/lib/auth/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { Field, FormError } from "@/components/mk/field";

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}

function SignupForm() {
  const [state, formAction] = useActionState<AuthResult, FormData>(signUp, undefined);
  const ref = useSearchParams().get("ref") ?? "";

  return (
    <div>
      <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.04em]">Create your account</h1>
      <p className="mt-2 text-[15.5px] text-fg-2">Free to start. No credit card.</p>
      <form action={formAction} className="mt-8 grid gap-5">
        {ref && <input type="hidden" name="ref" value={ref} />}
        <Field id="fullName" label="Full name" placeholder="Ada Lovelace" autoComplete="name" />
        <Field id="email" label="Email" type="email" placeholder="you@example.com" autoComplete="email" required />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          minLength={8}
          required
        />
        <label className="flex items-start gap-3 rounded-xl bg-paper-2 p-4 text-[13.5px] leading-snug text-fg-2">
          <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-[#5b3df5]" />
          <span>
            I have read the{" "}
            <Link href="/privacy" target="_blank" className="font-medium text-brand underline underline-offset-2">
              privacy notice
            </Link>{" "}
            and agree that Sparr stores the career details I enter in order to run its tools.
          </span>
        </label>
        <FormError>{state?.error}</FormError>
        <SubmitButton>Create account</SubmitButton>
      </form>
      <p className="mt-6 text-center text-[14.5px] text-fg-2">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-fg underline decoration-line-2 underline-offset-4 hover:decoration-fg">
          Log in
        </Link>
      </p>
    </div>
  );
}
