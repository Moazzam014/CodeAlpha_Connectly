import "dotenv/config";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "connectly-"));
const file = path.join(dir, "test.db");
process.env.DATABASE_URL = "file:" + file.replaceAll("\\", "/");
process.env.AUTO_INDEX = "false";
process.env.AI_ENABLED = "false";
const sql = new DatabaseSync(file);
sql.exec(
  fs.readFileSync(
    "backend/prisma/migrations/20261225000000_initial/migration.sql",
    "utf8",
  ),
);
sql.close();
export async function cleanup(db) {
  await db.$disconnect();
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
}
