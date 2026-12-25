# Connectly

**Moazzam Jamil Ainarkar · CodeAlpha Full Stack Development Internship · Task 2**
10 December 2026 – 10 January 2027

Connectly is an authenticated community feed with local semantic search. Members publish text posts, edit their profiles, follow people, like posts, comment and receive notifications. Discover searches names, handles and posts, or retrieves posts by meaning and asks a local model to select a supported sentence.

## Run locally

Use Node.js 24 and npm from the repository root in PowerShell. Stop Connectly before regenerating Prisma Client on Windows.

```powershell
npm.cmd ci
npm.cmd run init
npm.cmd run db
npm.cmd run dev
```

Open http://127.0.0.1:5174 and register. The database starts empty. React Router runs in Vite, which forwards /api to Express on 127.0.0.1:4002. Prisma 6.19.2 manages SQLite. The init script preserves existing .env settings and creates the default database file if missing. The db script deploys tracked SQL migrations and generates the matching client.

All signed-in members can see all profiles and posts. Following filters the feed. Emails and password hashes stay out of public profiles. Keep the exact ORIGIN in .env aligned with the browser address. Production mode requires HTTPS for secure cookies. Serve frontend/dist with SPA routing and proxy /api on the same origin for deployment.

## Authentication and authorization

Express hashes passwords with bcrypt and issues a seven-day HTTP-only session cookie. SQLite stores a digest of the session token. Writes require a matching origin and a custom request header. The server checks ownership before changing profiles, editing or deleting posts, deleting comments or marking notifications as read.

## Local AI

Connectly Discover uses retrieval-augmented generation (RAG). The server ranks posts by keyword matches and cosine similarity between Nomic embeddings stored in SQLite and the query vector. Qwen selects one sentence from the retrieved posts. The server checks the source ID and sentence against current records before showing the extract. If generation fails, matching posts remain available. If embeddings are unavailable, Discover falls back to keyword search.

Use a running Ollama instance with nomic-embed-text and qwen2.5:3b. Check with `ollama list`. The server calls loopback port 11434. See [.env.example](.env.example) for model names, TOP_K and connection settings. Set AI_ENABLED=false to disable inference. Restart after environment changes. Run `npm.cmd run index` after outages or model changes. Normal publishing schedules indexing automatically.

## Checks

On 25 December 2026, all 22 automated tests passed. Lint, the production build and the two-account Edge workflow passed. Live Ollama verification stored 768-dimensional vectors and returned a verified source for a semantic query in 6.854 seconds. See the [test report](docs/TEST_REPORT.md) for conditions and limitations.

| Command | Purpose |
| --- | --- |
| npm.cmd run lint | ESLint |
| npm.cmd test | Isolated Vitest and Supertest suite with substituted AI |
| npm.cmd run build | Vite production bundle |
| npm.cmd run browser | Test that bundle in installed Edge via Playwright |
| npm.cmd run live | Isolated real Ollama verification |

## Scope

This educational app uses initials, text posts and one extractive AI highlight per query. No image uploads. SQLite, in-process throttles and linear vector scans suit a small local community. Lists and feeds refresh on navigation or changes, with notification polling every 15 seconds. No password reset or email verification. The build is a frontend bundle, not a hosted deployment.

[Developer guide](docs/DEVELOPER_GUIDE.md) · [AI design](docs/AI_ARCHITECTURE.md) · [Test report](docs/TEST_REPORT.md) · [Demo](docs/DEMO_SCRIPT.md) · [Interview](docs/INTERVIEW_PREPARATION.md) · [Submission](docs/SUBMISSION_CHECKLIST.md)
