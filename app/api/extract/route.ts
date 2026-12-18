import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimitResponse(req, 10);
  if (limited) return limited;
  const [nodeMajor, nodeMinor] = process.versions.node.split(".").map(Number);
  if ((nodeMajor === 20 && nodeMinor < 16) || nodeMajor === 21 || (nodeMajor === 22 && nodeMinor < 3)) {
    return Response.json({ error: "PDF extraction needs Node.js 20.16+, 22.3+, or 23+. Upgrade Node.js, restart PrepAI, and try again." }, { status: 503 });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a PDF file to extract." }, { status: 400 });
  if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) return Response.json({ error: "PDF files must be under 10 MB." }, { status: 400 });
  let parser: { getText: () => Promise<{ text: string }>; destroy: () => Promise<void> } | undefined;
  try {
    const { PDFParse } = await import("pdf-parse");
    parser = new PDFParse({ data: new Uint8Array(await file.arrayBuffer()) });
    const parsed = await parser.getText();
    const text = parsed.text.replace(/\u0000/g, " ").trim().slice(0, 40_000);
    if (text.length < 30) return Response.json({ error: "No readable text found. This may be a scanned PDF; paste its text instead." }, { status: 422 });
    return Response.json({ name: file.name, text });
  } catch (error) {
    console.error("PDF text extraction failed:", error);
    return Response.json({ error: "Could not extract text from this PDF. Try re-exporting it from NovoResume, or paste the resume text instead." }, { status: 422 });
  } finally {
    await parser?.destroy().catch(() => undefined);
  }
}
