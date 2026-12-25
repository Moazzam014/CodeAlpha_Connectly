# How Connectly works

Start in frontend/src/main.jsx. BrowserRouter maps URLs to pages. App shares the signed-in member, notifications and the act function through React context. Auth.jsx handles registration and login. api.js wraps fetch and adds the required request header. The browser manages the HTTP-only cookie. The useData hook fetches a page again when a mutation changes the shared version. Feed and Post reuse the same rendering on multiple screens.

backend/server.js binds the loopback listener. backend/src/app.js defines the Express router under /api. JSON parsing has a 16 KB cap. Zod validates input. Writes require the configured Origin and X-Connectly header. No cross-origin access is enabled. Errors reach one handler that hides internal details.

| Endpoint | Behavior |
| --- | --- |
| POST /register, /login, /logout | Create or revoke a session |
| GET /session, /me | Optional session check and protected identity |
| PATCH /me | Change own name and bio |
| GET /users?q=, /users/:id | Public member fields |
| GET /users/:id/followers or /following | Traverse the relationship |
| PUT or DELETE /users/:id/follow | Set or remove a follow |
| GET or POST /posts | Read or publish |
| GET, PATCH or DELETE /posts/:id | Detail and owner operations |
| PUT or DELETE /posts/:id/like | Change a reaction |
| POST /posts/:id/comments, DELETE /comments/:id | Add or remove a reply |
| GET /notifications, PATCH /notifications/:id | List or read, using all for bulk updates |
| GET /ai, POST /discover | Model availability and retrieval with q and optional numeric author |

Registration lowercases email and username. bcrypt hashes passwords at cost 12. A random 32-byte token identifies a seven-day session. SQLite stores only its SHA-256 digest. The authenticated session supplies the actor ID. Prisma writes include ownership in the record selector, so guessing an ID cannot grant edit rights.

In backend/prisma/schema.prisma, a user has many posts. Comments and likes reference both a post and a user. Follow links two users in different roles. Unique pairs stop duplicate likes and follows. The feed orders decreasing IDs and uses before for the next 15 records. following=1 requires a matching follower edge. author and q filter by member and content. cards in db.js selects public authors, counts and the viewer’s like.

The notification and interaction share a transaction. Unique event keys deduplicate follows and likes. Each comment has its own key. Removing a like or follow removes its notification. Foreign keys cascade deleted comments, posts and dependent records. Only the recipient can mark an alert read.

For Discover, read indexPosts, cosine, discover and validate in backend/src/ai/search.js. An embedding is a numeric description of text. Cosine compares vector direction. Retrieval supplies matching documents to the language model, which picks a sentence. The server checks it against the source before display.
