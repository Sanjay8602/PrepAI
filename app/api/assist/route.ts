import { streamText } from "ai";
import { z } from "zod";
import { coachSystem, getChatModel } from "@/lib/ai";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const requestSchema = z.object({
  prompt: z.string().trim().min(1).max(16_000),
  mode: z.string().trim().max(1_000).optional(),
  context: z.string().max(40_000).optional(),
});

export async function POST(req: Request) {
  const limited = rateLimitResponse(req, 15);
  if (limited) return limited;
  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please provide a prompt within the supported size limits." }, { status: 400 });
  const model = getChatModel();
  if (!model) return Response.json({ error: "AI is not configured yet. Add GROQ_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY, or OPENAI_API_KEY to .env.local, then restart the server." }, { status: 503 });
  const { prompt, mode, context } = parsed.data;
  const result = streamText({
    model,
    system: coachSystem,
    prompt: `${mode ? `Task: ${mode}\n\n` : ""}${context ? `Context:\n${context}\n\n` : ""}${prompt}`,
    maxTokens: 2_000,
  });
  return result.toDataStreamResponse({ getErrorMessage: () => "The AI provider could not complete this request. Check the configured API key and try again." });
}
