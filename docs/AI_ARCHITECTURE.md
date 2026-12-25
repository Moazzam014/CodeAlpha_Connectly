# Connectly Discover

```mermaid
flowchart TD
  A[Authenticated write] --> B[(SQLite posts)]
  B --> C[Background indexer]
  C --> D[Ollama nomic-embed-text]
  D --> E[(PostEmbedding)]
  F[Authenticated query] --> G[Keyword and cosine ranking]
  F --> D
  E --> G
  B --> G
  G --> H[Reload current top posts]
  H --> I[Local Qwen structured extraction]
  I --> J[Check schema, ID and exact sentence]
  J --> K[Reload cards and display verified extract]
  H --> L[Retrieval only on failure]
```

Post writes schedule a debounced scan. The indexer compares SHA-256 text hashes and the installed model digest, embeds changed search_document inputs, and rechecks text before saving JSON vectors and dimensions. updatedAt on PostEmbedding records the last index write. Editing invalidates the old row in the same transaction. Deletion cascades.

Discover reads the authenticated community, optionally filtered by author. It embeds search_query input, rejects stale or incompatible vectors and adds 0.4 times keyword coverage to nonnegative cosine similarity. A keyword hit or cosine of at least 0.55 qualifies. This heuristic can miss relevant posts or find unrelated ones. TOP_K defaults to four and caps at six.

The model receives only the question and numeric IDs with up to 650 characters per post. Instructions are separate from untrusted JSON. Common injection patterns bypass generation or exclude documents. Pattern matching is incomplete. The model has no tools. It returns a single extract, sourceId and insufficient flag under a JSON schema. Unknown IDs, unsupported sentences, stale results and malformed output are discarded. React renders text. Author identity and counts come from SQLite. An extract may omit nuance or repeat an inaccurate claim by a member.

One indexing or search job runs at a time per server process. Model lookup, embedding and generation timeouts default to 2, 30 and 90 seconds. Generation uses a 4096-token window and 220 output tokens. Busy, offline and unindexed requests can use keywords. Failed generation leaves retrieved cards available. No fine-tuning or conversation storage is involved.
