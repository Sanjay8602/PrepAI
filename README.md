# PrepAI

PrepAI is a guest-mode job and interview preparation copilot built with Next.js 15, TypeScript, Tailwind CSS 3, the Vercel AI SDK, and optional Upstash Vector.

## Run locally

1. Install Node.js 20 or newer.
2. From this folder, run `npm install` to sync `package.json`, `package-lock.json`, and `node_modules`.
3. Copy `.env.example` to `.env.local` and configure at least one chat model provider key.
4. Run `npm run dev` and open `http://localhost:3000`.

If upgrading from the earlier Tailwind 4 setup, stop the dev server before step 2, then clear Next's cache after installation (`Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue` in PowerShell).

## Providers

Chat uses Groq first (`openai/gpt-oss-120b`), then Gemini (`gemini-3.8-flash`) if Groq is not configured, then OpenAI (`gpt-4o-mini`) if neither free-provider key is configured. These are selected by key availability at server start; if a provider key is invalid or its service is unavailable, correct/remove that key and restart the dev server to use the next configured provider.

Document embeddings use OpenAI `text-embedding-3-small` (768 dimensions) when `OPENAI_API_KEY` is configured, or Gemini `gemini-embedding-001` (768 dimensions) otherwise. Chat and embeddings can use separate providers. For vector retrieval, the Upstash Vector index must have dimension **768** and metadata filtering enabled.

## Features

- Resume to job description matching with streamed, schema-validated JSON.
- PDF, TXT, and Markdown resume/document uploads. Scanned PDFs need OCR elsewhere or pasted text.
- Document chat with streamed responses, recent conversation context, local fallback context, optional Upstash Vector retrieval, and source citations.
- Interview question generation, mock interview practice, answer evaluation, and a 4-week learning path.
- Guest conversation history saved in the browser's localStorage.

## Environment variables

See `.env.example`: `GROQ_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` (or `GEMINI_API_KEY`), `OPENAI_API_KEY`, `UPSTASH_VECTOR_REST_URL`, and `UPSTASH_VECTOR_REST_TOKEN`. Keep keys in `.env.local`; never expose them to browser code or commit them.

Without Upstash credentials, document chat still works from files attached in the current browser session. Without an AI key, the app explains how to configure one.
