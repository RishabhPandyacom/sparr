import { ImageResponse } from "next/og";

export const alt = "Sparr: the workspace for your job search";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #fbfaf8 0%, #eeeaff 100%)",
          color: "#171512",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: "#171512",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              gap: 6,
              padding: 12,
            }}
          >
            <div style={{ width: 8, height: 14, background: "rgba(255,255,255,.55)", borderRadius: 3 }} />
            <div style={{ width: 8, height: 22, background: "rgba(255,255,255,.8)", borderRadius: 3 }} />
            <div style={{ width: 8, height: 32, background: "#fff", borderRadius: 3 }} />
          </div>
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>Sparr</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3, maxWidth: 980 }}>
            Everything for the job hunt, in one calm workspace.
          </div>
          <div style={{ fontSize: 32, color: "#55504a", maxWidth: 900 }}>
            Résumé builder · Mock interviews · Application tracker · Salary negotiator
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
