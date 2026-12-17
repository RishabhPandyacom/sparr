import { HeaderShell } from "./header-shell";

/** Static shell; signed-in state is resolved in the browser (see HeaderShell). */
export function SiteHeader() {
  return <HeaderShell />;
}
