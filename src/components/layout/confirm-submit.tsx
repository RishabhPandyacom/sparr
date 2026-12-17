"use client";

import { Button } from "@/components/ui/button";

/**
 * A submit button that asks first. Server-action forms delete on submit, so
 * destructive ones go through this rather than a bare button.
 */
export function ConfirmSubmit({
  message,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { message: string }) {
  return (
    <Button
      type="submit"
      {...props}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
