import fs from "node:fs";
if (!fs.existsSync(".env")) fs.copyFileSync(".env.example", ".env");
fs.closeSync(fs.openSync("backend/prisma/connectly.db", "a"));
