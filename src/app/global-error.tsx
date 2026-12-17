"use client";

/** Last-resort boundary: it replaces the whole document, so it carries its own html and body and no app styles. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fbfaf8", color: "#171512" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div>
            <h1 style={{ fontSize: 28, margin: 0 }}>Something went wrong</h1>
            <p style={{ color: "#5f5a52", maxWidth: 420, margin: "12px auto 24px" }}>
              Sparr hit a problem loading this page. Nothing you saved has been lost.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{ background: "#171512", color: "#fff", border: 0, borderRadius: 999, padding: "10px 20px", fontSize: 14, cursor: "pointer" }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
