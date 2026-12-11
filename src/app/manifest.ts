import type { MetadataRoute } from "next";
import { APP_NAME, APP_TAGLINE } from "@/constants/app";
import { asset } from "@/lib/static";

/** Web app manifest: name and home-screen icons (generated from public/logo.png). */
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${APP_NAME} · ${APP_TAGLINE}`,
    short_name: APP_NAME,
    description: `${APP_NAME}: blind, human-ranked evaluation of translation, speech-to-text and text-to-speech models for African languages.`,
    start_url: asset("/"),
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: asset("/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: asset("/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: asset("/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
