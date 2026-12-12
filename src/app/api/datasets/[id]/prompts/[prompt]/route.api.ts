import { SampleError, sampleAudio, sampleText } from "@/lib/samples";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * A dataset prompt in another language, for the speech pages.
 *   ?lang=sw            → { text } (machine-translated; the prompt itself for its own language)
 *   ?lang=sw&as=audio   → the prompt spoken in that language (speech recognition input)
 */
export async function GET(request: Request, ctx: { params: Promise<{ id: string; prompt: string }> }) {
  const { id, prompt } = await ctx.params;
  const params = new URL(request.url).searchParams;
  const lang = params.get("lang") ?? "en";

  try {
    if (params.get("as") !== "audio") return Response.json({ text: await sampleText(id, prompt, lang) });

    const { bytes, type } = await sampleAudio(id, prompt, lang);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    if (error instanceof SampleError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not prepare this sample right now." }, { status: 502 });
  }
}
