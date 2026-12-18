# PrepAI

PrepAI is a guest-mode job and interview preparation copilot built with Next.js 15, TypeScript, Tailwind CSS 3, the Vercel AI SDK, and Chroma for local vector search.

## Run locally

1. Install Node.js 20.16 or newer and Docker Desktop.
2. From this folder, run `npm install`.
3. Copy `.env.example` to `.env.local`; add `GROQ_API_KEY` for free chat and `GOOGLE_GENERATIVE_AI_API_KEY` for free-tier embeddings (if available for your Google project).
4. Start Chroma with `docker compose up -d`.
5. Run `npm run dev` and open `http://localhost:3000`.

To stop Chroma, run `docker compose down`. Its data remains in the ignored `chroma-data` folder. Chroma is bound to localhost and has no authentication by default; keep it local or secure it before exposing it on a network.

If upgrading from the earlier Tailwind 4 setup, stop the dev server before running `npm install`, then clear Next's cache (`Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue` in PowerShell).

## Providers and cost

Chat uses Groq first (`openai/gpt-oss-120b`), Gemini (`gemini-3.8-flash`) if Groq is not configured, then OpenAI (`gpt-4o-mini`). Selection is based on configured keys; a provider error does not trigger automatic retry with another provider.

Document embeddings use Google `gemini-embedding-001` by default, or OpenAI `text-embedding-3-small` if `OPENAI_API_KEY` is set. Leave `OPENAI_API_KEY` unset to avoid paid OpenAI calls. The code creates a Chroma collection using 768-dimensional embeddings. Google free-tier access depends on your project; if you want no billing, keep the project on Google's free tier.

Chroma software is open source and runs locally without an API key. This avoids an Upstash account and database key; you still need to run the local Chroma service. Without Chroma running, document chat can use files attached during the current browser session, but vector retrieval is unavailable.

## Features

- Resume to job description matching with streamed, schema-validated JSON.
- PDF, TXT, and Markdown resume/document uploads. Scanned PDFs need OCR elsewhere or pasted text.
- Document chat with streamed responses, recent conversation context, local fallback context, optional Chroma retrieval, and source citations.
- Interview question generation, mock interview practice, answer evaluation, and a 4-week learning path.
- Guest conversation history saved in the browser's localStorage.

## Environment variables

See `.env.example`: `GROQ_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` (or `GEMINI_API_KEY`), `OPENAI_API_KEY` (optional; paid), and `CHROMA_URL` (defaults to `http://127.0.0.1:8000`). Keep API keys in `.env.local`; never expose them to browser code or commit them.
