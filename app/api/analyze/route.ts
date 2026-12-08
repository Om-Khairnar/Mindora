import { analyze, type AnalyzeRequest } from "@/lib/analysis";
import { SCALES } from "@/lib/scales";

export async function POST(request: Request) {
  let body: AnalyzeRequest;
  try {
    body = (await request.json()) as AnalyzeRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const scale = SCALES.find((s) => s.id === body?.scaleId);
  if (!scale || !Array.isArray(body.responses) || body.responses.length !== scale.items.length) {
    return Response.json({ error: "Unknown scale or malformed responses." }, { status: 400 });
  }
  const valid = new Set(scale.options.map((o) => o.value));
  if (body.responses.some((v) => v !== null && !valid.has(v))) {
    return Response.json({ error: "Response values are out of range." }, { status: 400 });
  }
  if (body.responses.every((v) => v === null)) {
    return Response.json({ error: "Answer at least one item before running the analysis." }, { status: 400 });
  }

  const analysis = await analyze({
    scaleId: scale.id,
    responses: body.responses,
    suggestions: body.suggestions,
    note: typeof body.note === "string" ? body.note.slice(0, 20000) : "",
  });

  return Response.json({ analysis });
}
