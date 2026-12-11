import { cookies } from "next/headers";
import { inferenceMode } from "@/lib/inference";
import { DEMO_BAR_COOKIE } from "@/lib/demo-bar";
import { DismissDemoBar } from "./demo-notice-close";

/** Thin strip above the top bar, shown only while the app runs without real models. Closeable. */
export async function DemoBar() {
  if (inferenceMode() !== "demo") return null;
  if ((await cookies()).get(DEMO_BAR_COOKIE)?.value === "hidden") return null;
  return (
    <DismissDemoBar>
      <span className="font-semibold">Demo mode</span>
      <span className="opacity-80">
        {" "}
        · placeholder outputs
        <span className="hidden sm:inline">
          , votes kept separate. Add <code className="font-mono">HF_TOKEN</code> to run real models
        </span>
        .
      </span>
    </DismissDemoBar>
  );
}
