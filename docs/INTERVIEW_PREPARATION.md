# Interview questions

1. **Why React Router?** Each post and profile has a shareable path. React changes views without reloading the entire application.
2. **How is state refreshed?** Successful mutations update a context version. Data hooks fetch current database records.
3. **What makes sessions persistent?** A seven-day HTTP-only cookie maps to a hashed token in SQLite.
4. **Why hash passwords differently from tokens?** Passwords need slow bcrypt verification. Session tokens already contain 32 random bytes.
5. **How are cross-site writes restricted?** Strict SameSite cookies, an exact Origin check and a required custom header protect writes.
6. **Can another user edit my post?** The update selector requires both the post ID and authenticated owner ID.
7. **Why use composite uniqueness?** A user can like many posts but can have only one like per post. Follow pairs work similarly.
8. **What orders the feed?** Descending auto-incrementing IDs. Earlier pages use IDs below the last displayed one.
9. **What makes notifications consistent?** Transactions pair interactions with alerts. Deletes cascade or remove related event keys.
10. **Why SQLite?** It is a persistent local file with relational constraints. Concurrent writes and large vector scans limit scale.
11. **What does retrieval add?** It supplies real, current posts to a local model at request time.
12. **What does cosine similarity measure?** The dot product divided by both vector lengths, comparing direction independently of magnitude.
13. **How do you detect stale embeddings?** Compare content hashes and model digests, check dimensions and reload selected records.
14. **How do you limit hallucination?** Require one exact source sentence with a valid ID and reject malformed or unsupported output. Relevance still needs human judgment.
15. **What happens during an outage?** Publishing continues. Discover uses keyword matches or retrieved cards without claiming a generated summary. Reindex missed posts after recovery.
