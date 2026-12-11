import { SampleError, sampleAudio, sampleText } from "@/lib/samples";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * A built-in sample prompt in the given language.
 *   ?lang=sw            → { text }
 *   ?lang=sw&as=audio   → the spoken sample (ASR input); its script in X-Sample-Text
 */
export async function GET(request: Request, ctx: RouteContext<"/api/samples/[index]">) {
  const { index } = await ctx.params;
  const params = new URL(request.url).searchParams;
  const lang = params.get("lang") ?? "en";
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0) return Response.json({ error: "No such sample." }, { status: 404 });

  try {
    if (params.get("as") !== "audio") return Response.json({ text: await sampleText(i, lang) });

    const { bytes, type, text } = await sampleAudio(i, lang);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": type,
        "X-Sample-Text": encodeURIComponent(text),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    if (error instanceof SampleError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not prepare this sample right now." }, { status: 502 });
  }
}
