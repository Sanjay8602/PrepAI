# PrepAI Project Context

Last updated: 2026-12-14

## Project

PrepAI is a Next.js 15 App Router + TypeScript career preparation copilot. The MVP is guest-mode and uses Tailwind CSS, the Vercel AI SDK, OpenAI-compatible model endpoints, and optional Upstash Vector.

## Implemented

- Dark, responsive landing page with product overview and links into the workspace (`app/page.tsx`).
- Responsive workspace shell with sidebar navigation and guest mode (`app/workspace/page.tsx`).
- Resume and job description matcher UI with generated match analysis, strengths, missing skills, improved bullet suggestions, and cover letter prompt.
- PDF, TXT, and Markdown resume uploads (PDF parsing is text-based; scanned PDFs need OCR) and document chat UI with streamed responses, localStorage conversation history, source context, and optional vector indexing/retrieval.
- Role-specific interview question generation, one-question-at-a-time mock interview prompt flow, answer evaluation, and learning plan generation.
- Shared streaming AI endpoint using Vercel AI SDK (`app/api/assist/route.ts`). Selects current Groq GPT-OSS 120B, Gemini 3.8 Flash, or OpenAI model based on configured keys; validates prompt sizes.
- Resume match endpoint streams schema-validated structured JSON (`app/api/match/route.ts`).
- PDF text extraction endpoint with 10 MB limit (`app/api/extract/route.ts`).
- Optional Upstash Vector document indexing/retrieval with Gemini or OpenAI 768-dimensional embeddings and guest-scoped filters (`app/api/documents/route.ts`).
- Environment template, project scripts/configuration, and setup notes (`.env.example`, `package.json`, `README.md`).

## Known limitations / not verified

- Dependencies are installed and the latest isolated Next.js production build passes. The dev server started by the assistant has been stopped, ports 3000/3001 are clear, and the stale `.next` cache was removed after concurrent dev/build processes corrupted its trace/manifests. Run `npm run dev` to start a fresh server.
- PDF parsing extracts embedded text only; it does not OCR scanned documents.
- Provider selection falls back when a higher-priority key is absent. A failing configured provider needs its key/model corrected or removed before restart; request-time automatic failover is not implemented.
- Upstash retrieval requires an index configured for 768 dimensions. Live indexing, embeddings, and retrieval have not been tested with user credentials.
- Guest chat history is saved in localStorage; there is no account system or server-side durable session memory.
- In-memory per-process rate limits now cap chat, matcher, document, and PDF extraction requests. They are a basic guest-mode safeguard, not a distributed rate limiter.
- `npm audit --omit=dev` reports 6 production advisories (5 low, 1 high), primarily from the required Vercel AI SDK 4 / Zod 3 dependency stack. npm's suggested complete fixes require major migrations; these were not applied to avoid breaking the selected SDK/runtime contracts.
- No automated test suite exists. A production build and HTTP smoke check have been run.

## Latest implementation pass

- Replaced Tailwind 4 with Tailwind 3.4.17/PostCSS/Autoprefixer to avoid the reported ESM `magic-string` crash. Added Tailwind content scanning and a Next config option for isolated builds.
- Added size/schema validation, streaming JSON-schema resume match output, chunk-safe text stream parsing, text-based PDF extraction, Gemini/OpenAI embeddings at 768 dimensions, Upstash guest filters, and per-process API rate limits.
- Updated Groq/Gemini model IDs and provider setup documentation. Shared model configuration is in `lib/ai.ts` so route modules export only supported handlers/config.
- Upgraded to patched Next.js 15.5.29, refreshed package lock, pinned safe PostCSS/jsondiffpatch versions through compatible overrides, and set project-local output tracing root.
- Expanded `.gitignore` for Next.js and deployment outputs, caches, logs, build artifacts, local environment secrets, and OS metadata while explicitly keeping `.env.example` tracked.
- `npx tsc --noEmit` and the final isolated production build pass. Before cache cleanup, HTTP smoke check returned 200 for `/` and `/workspace`; matcher API returned 400 for invalid input as expected. The assistant's dev server is stopped so the user can start a single local instance without port/trace conflicts.
- `npm audit --omit=dev` reports 6 production advisories (5 low, 1 high); the remaining findings are in the required AI SDK 4 / Zod 3 dependency stack and npm's suggested complete fixes require major-version migrations.
- Updated the landing page copyright year to 2026.

## Required project context maintenance

Whenever code is added, changed, or removed in this project, update this `context.md` file in the same work session. Keep the implemented-features list and limitations accurate, add material decisions or new files where useful, and refresh the `Last updated` date. Do not claim a feature is verified unless it has actually been run and checked.

## Configuration

Copy `.env.example` to `.env.local`. Supported variables: `GROQ_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` (or `GEMINI_API_KEY`), `OPENAI_API_KEY`, `UPSTASH_VECTOR_REST_URL`, and `UPSTASH_VECTOR_REST_TOKEN`. Never commit secrets.
