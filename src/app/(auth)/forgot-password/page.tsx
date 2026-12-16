"use client";

import { useState } from "react";
import Link from "next/link";
import { Field, FormError, FormNotice } from "@/components/mk/field";
import { MkButton } from "@/components/mk/mk-button";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/dashboard/settings/account`,
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <div>
      <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.04em]">Reset your password</h1>
      <p className="mt-2 text-[15.5px] text-fg-2">We&apos;ll email you a link to set a new password.</p>
      {sent ? (
        <div className="mt-8">
          <FormNotice>If an account exists for {email}, a reset link is on its way.</FormNotice>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 grid gap-5">
          <Field
            id="email"
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <FormError>{error}</FormError>
          <MkButton type="submit" variant="brand" size="lg" className="w-full" disabled={loading}>
            Send reset link
          </MkButton>
        </form>
      )}
      <p className="mt-6 text-center text-[14.5px] text-fg-2">
        <Link href="/login" className="font-medium text-fg underline decoration-line-2 underline-offset-4 hover:decoration-fg">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
