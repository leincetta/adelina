import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site-config";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "#f6f0e5",
          color: "#ee422a",
          fontFamily: "Helvetica, Arial, sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 132,
            fontWeight: 700,
            letterSpacing: -2,
            display: "flex",
          }}
        >
          Adelina
        </div>
        <div
          style={{
            marginTop: 20,
            fontSize: 30,
            letterSpacing: 1,
            color: "#6b5f52",
            display: "flex",
          }}
        >
          Small-batch gelato — Brooklyn
        </div>
      </div>
    ),
    { ...size }
  );
}
