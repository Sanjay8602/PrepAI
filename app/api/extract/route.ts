import pdfParse from "pdf-parse";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimitResponse(req, 10);
  if (limited) return limited;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a PDF file to extract." }, { status: 400 });
  if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) return Response.json({ error: "PDF files must be under 10 MB." }, { status: 400 });
  try {
    const parsed = await pdfParse(Buffer.from(await file.arrayBuffer()));
    const text = parsed.text.replace(/\u0000/g, " ").trim().slice(0, 40_000);
    if (text.length < 30) return Response.json({ error: "No readable text found. This may be a scanned PDF; paste its text instead." }, { status: 422 });
    return Response.json({ name: file.name, text });
  } catch {
    return Response.json({ error: "Could not read this PDF. Try a text-based PDF or paste the text." }, { status: 422 });
  }
}
