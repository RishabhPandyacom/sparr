"use client";

import { ErrorView } from "@/components/layout/error-view";

export default function RootError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView title="Something went wrong" body="That did not load. Nothing you saved has been lost. Try again, and if it keeps happening, come back in a few minutes." onRetry={reset} />;
}
