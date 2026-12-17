import { ErrorView } from "@/components/layout/error-view";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return <ErrorView code="404" title="We couldn't find that page" body="The link may be out of date, or the page may have been removed or made private." />;
}
