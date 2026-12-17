"use client";

import { ErrorView } from "@/components/layout/error-view";

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorView
      title="This screen could not load"
      body="Your data is safe. The page hit a problem while opening. Try again, or head back to Today."
      onRetry={reset}
      home="/dashboard"
    />
  );
}
