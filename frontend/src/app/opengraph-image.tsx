import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const size = { width: 1200, height: 630 };
export const alt = "QuillPocket – Clear your mind. Organize your day.";

export default async function Image() {
  const logo = await readFile(path.join(process.cwd(), "public/logo.png"));
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 90,
        width: "100%",
        height: "100%",
        background: "#f3f1ff",
        color: "#201e32",
        fontWeight: 700,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", fontSize: 44, marginBottom: 48 }}>
        <img width={66} height={66} src={`data:image/png;base64,${logo.toString("base64")}`} alt="" />
        QuillPocket
      </div>
      <div style={{ fontSize: 100, letterSpacing: -5 }}>Clear your mind.</div>
      <div style={{ fontSize: 100, letterSpacing: -5, color: "#6457f9" }}>Organize your day.</div>
    </div>,
    size,
  );
}
