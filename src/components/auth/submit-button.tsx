"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { MkButton } from "@/components/mk/mk-button";

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <MkButton type="submit" variant="brand" size="lg" className="w-full" disabled={pending}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </MkButton>
  );
}
