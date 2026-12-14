import { Index } from "@upstash/vector";
import { z } from "zod";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const payloadSchema = z.object({
  documents: z.array(z.object({ name: z.string().min(1).max(160), text: z.string().min(1).max(40_000) })).min(1).max(8),
  guestId: z.string().regex(/^[a-zA-Z0-9_-]{8,80}$/),
});

function getIndex() {
  const url = process.env.UPSTASH_VECTOR_REST_URL;
  const token = process.env.UPSTASH_VECTOR_REST_TOKEN;
  if (!url || !token) return null;
  return new Index({ url, token });
}

async function embed(texts: string[]): Promise<number[][]> {
  const googleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  if (process.env.OPENAI_API_KEY) {
    const response = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "text-embedding-3-small", dimensions: 768, input: texts }),
    });
    if (!response.ok) throw new Error(`OpenAI embeddings failed (${response.status}).`);
    const body = await response.json() as { data: { index: number; embedding: number[] }[] };
    return body.data.sort((a, b) => a.index - b.index).map((item) => item.embedding);
  }
  if (googleKey) {
    const vectors = await Promise.all(texts.map(async (text) => {
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent", {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": googleKey },
        body: JSON.stringify({ model: "models/gemini-embedding-001", content: { parts: [{ text }] }, outputDimensionality: 768 }),
      });
      if (!response.ok) throw new Error(`Gemini embeddings failed (${response.status}).`);
      const body = await response.json() as { embedding?: { values?: number[] } };
      if (!body.embedding?.values) throw new Error("Gemini returned no embedding vector.");
      return body.embedding.values;
    }));
    return vectors;
  }
  throw new Error("Vector search needs OPENAI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY for embeddings. Document chat still works with the text kept in this session.");
}

function chunkText(text: string) {
  const normalized = text.replace(/\r/g, "").replace(/[ \t]+/g, " ").trim();
  const chunks: string[] = [];
  const max = 1_000, overlap = 120;
  for (let start = 0; start < normalized.length; start += max - overlap) {
    const raw = normalized.slice(start, start + max);
    const lastBoundary = Math.max(raw.lastIndexOf("\n"), raw.lastIndexOf(". "), raw.lastIndexOf(" "));
    const end = lastBoundary > max * 0.55 ? lastBoundary + 1 : raw.length;
    const chunk = raw.slice(0, end).trim();
    if (chunk.length > 40) chunks.push(chunk);
    if (start + end >= normalized.length) break;
    start += end - (max - overlap);
  }
  return chunks;
}

export async function POST(req: Request) {
  const limited = rateLimitResponse(req, 8);
  if (limited) return limited;
  const index = getIndex();
  if (!index) return Response.json({ error: "Vector storage isn't configured. Add the Upstash Vector URL and token." }, { status: 503 });
  const parsed = payloadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Upload up to 8 readable documents, each under 40 KB." }, { status: 400 });
  try {
    const { documents, guestId } = parsed.data;
    const chunks = documents.flatMap((document) => chunkText(document.text).map((text, chunk) => ({ source: document.name, text, chunk })));
    if (!chunks.length) return Response.json({ error: "No readable text found in those files." }, { status: 400 });
    if (chunks.length > 120) return Response.json({ error: "These documents are too large to index in one upload. Try fewer or shorter files." }, { status: 413 });
    const vectors = await embed(chunks.map((chunk) => chunk.text));
    await index.upsert(chunks.map((chunk, i) => ({
      id: `${guestId}-${crypto.randomUUID()}`,
      vector: vectors[i],
      metadata: { guestId, source: chunk.source, chunk: chunk.chunk, text: chunk.text },
    })));
    return Response.json({ indexed: chunks.length });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not index these documents." }, { status: 502 });
  }
}

export async function GET(req: Request) {
  const limited = rateLimitResponse(req, 30);
  if (limited) return limited;
  const index = getIndex();
  if (!index) return Response.json({ error: "Vector storage isn't configured." }, { status: 503 });
  const url = new URL(req.url);
  const query = (url.searchParams.get("q") || "").trim().slice(0, 2_000);
  const guestId = url.searchParams.get("guestId") || "";
  if (!query || !/^[a-zA-Z0-9_-]{8,80}$/.test(guestId)) return Response.json({ error: "A query and valid guest session are required." }, { status: 400 });
  try {
    const [vector] = await embed([query]);
    const matches = await index.query({ vector, topK: 6, includeMetadata: true, includeData: true, filter: `guestId = '${guestId}'` });
    const context = matches.filter((item) => item.metadata?.text).map((item) => `[Source: ${item.metadata?.source || "document"}] ${item.metadata?.text}`).join("\n\n");
    return Response.json({ context });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not retrieve matching document sections." }, { status: 502 });
  }
}
