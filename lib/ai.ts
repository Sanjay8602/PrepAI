import { createOpenAI } from "@ai-sdk/openai";

export function getChatModel() {
  if (process.env.GROQ_API_KEY) {
    return createOpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: "https://api.groq.com/openai/v1" }).chat("openai/gpt-oss-120b");
  }
  const googleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  if (googleKey) {
    return createOpenAI({ apiKey: googleKey, baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/" }).chat("gemini-3.8-flash");
  }
  if (process.env.OPENAI_API_KEY) {
    return createOpenAI({ apiKey: process.env.OPENAI_API_KEY }).chat("gpt-4o-mini");
  }
  return null;
}

export const coachSystem = `You are PrepAI, a precise and encouraging career interview coach. Give practical, specific feedback and never invent candidate experience. Keep answers useful and concise. For resume analysis, report a 0-100 match score, strengths, missing skills, fact-preserving bullet rewrites, and a tailored short cover letter. For answer evaluation, score technical accuracy, structure, clarity, and completeness out of 10 with concrete next steps. For mock interviews, ask one question at a time and evaluate the last answer before moving on. In document chat, ground claims in the supplied sources and cite their file names. If information is missing, say so.`;
