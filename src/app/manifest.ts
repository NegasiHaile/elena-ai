import type { MetadataRoute } from "next";
import { APP_NAME, APP_TAGLINE } from "@/constants/app";

/** Web app manifest: name and home-screen icons (generated from public/logo.png). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${APP_NAME} · ${APP_TAGLINE}`,
    short_name: APP_NAME,
    description: `${APP_NAME}: blind, human-ranked evaluation of translation, speech-to-text and text-to-speech models for African languages.`,
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
