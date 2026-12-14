import { streamObject } from "ai";
import { z } from "zod";
import { coachSystem, getChatModel } from "@/lib/ai";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const inputSchema = z.object({ resume: z.string().trim().min(40).max(18_000), jobDescription: z.string().trim().min(40).max(18_000) });
const matchSchema = z.object({
  matchScore: z.number().min(0).max(100).describe("Overall match score from 0 to 100"),
  strongMatches: z.array(z.string()).min(1).max(8),
  missingSkills: z.array(z.string()).max(10),
  improvedBullets: z.array(z.string()).max(6).describe("Resume bullet rewrites that do not invent facts or metrics"),
  coverLetter: z.string().max(1800),
});

export async function POST(req: Request) {
  const limited = rateLimitResponse(req, 10);
  if (limited) return limited;
  const parsed = inputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Add at least 40 characters of resume text and job description." }, { status: 400 });
  const model = getChatModel();
  if (!model) return Response.json({ error: "Add an AI provider key to .env.local and restart the server." }, { status: 503 });
  const { resume, jobDescription } = parsed.data;
  const result = streamObject({
    model,
    schema: matchSchema,
    system: coachSystem,
    prompt: `Compare the resume with the job description. Use only facts from the resume. Do not make up employers, projects, skills, dates, or metrics. Return a balanced fit score and actionable output.\n\nRESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jobDescription}`,
  });
  return result.toTextStreamResponse({ headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
