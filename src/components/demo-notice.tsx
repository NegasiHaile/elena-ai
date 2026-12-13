import { cookies } from "next/headers";
import { inferenceMode } from "@/lib/inference";
import { DEMO_BAR_COOKIE } from "@/lib/demo-bar";
import { STATIC } from "@/lib/static";
import { DismissDemoBar } from "./demo-notice-close";

/** Thin strip above the top bar, shown only while the app runs without real models. Closeable. */
export async function DemoBar() {
  // GitHub Pages build: prerendered, so the dismissed state is read in the browser.
  if (STATIC) {
    return (
      <DismissDemoBar readCookie>
        <span className="font-semibold">Static demo</span>
        <span className="opacity-80">
          {" "}
          · For now, votes stay in this browser
          <span className="hidden sm:inline"> until the full app is live</span>
          .
        </span>
      </DismissDemoBar>
    );
  }
  if (inferenceMode() !== "demo") return null;
  if ((await cookies()).get(DEMO_BAR_COOKIE)?.value === "hidden") return null;
  return (
    <DismissDemoBar>
      <span className="font-semibold">Demo mode</span>
      <span className="opacity-80">
        {" "}
        · For now, outputs are placeholders
        <span className="hidden sm:inline"> until real models are connected</span>
        .
      </span>
    </DismissDemoBar>
  );
}
