"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn, type AuthResult } from "@/lib/auth/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { Field, FormError, FormNotice } from "@/components/mk/field";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectedFrom") ?? "/dashboard";
  const checkEmail = searchParams.get("checkEmail");
  const [state, formAction] = useActionState<AuthResult, FormData>(signIn, undefined);

  return (
    <div>
      <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.04em]">Welcome back</h1>
      <p className="mt-2 text-[15.5px] text-fg-2">Log in to pick up where you left off.</p>
      <form action={formAction} className="mt-8 grid gap-5">
        {checkEmail && <FormNotice>Check your email to confirm your account, then log in.</FormNotice>}
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <Field id="email" label="Email" type="email" placeholder="you@example.com" autoComplete="email" required />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          hint={
            <Link href="/forgot-password" className="text-[13px] text-fg-3 hover:text-fg">
              Forgot password?
            </Link>
          }
        />
        <FormError>{state?.error}</FormError>
        <SubmitButton>Log in</SubmitButton>
      </form>
      <p className="mt-6 text-center text-[14.5px] text-fg-2">
        New to Sparr?{" "}
        <Link href="/signup" className="font-medium text-fg underline decoration-line-2 underline-offset-4 hover:decoration-fg">
          Create an account
        </Link>
      </p>
    </div>
  );
}
