"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { MkButton } from "@/components/mk/mk-button";
import { cn } from "@/lib/utils";

/**
 * Pending-aware submit button. Auth screens use the full-width brand style;
 * inside the app pass `inline` for the quieter black primary that matches the shell.
 */
export function SubmitButton({
  children,
  inline = false,
  className,
}: {
  children: React.ReactNode;
  inline?: boolean;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <MkButton
      type="submit"
      variant={inline ? "primary" : "brand"}
      size={inline ? "md" : "lg"}
      className={cn(!inline && "w-full", className)}
      disabled={pending}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </MkButton>
  );
}
