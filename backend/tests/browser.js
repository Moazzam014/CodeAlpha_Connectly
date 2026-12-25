import { cleanup } from "./isolate.js";
import { chromium } from "playwright";
import express from "express";
import assert from "node:assert/strict";
import path from "node:path";
import { db } from "../src/db.js";
import app from "../src/app.js";
app.use(express.static("frontend/dist"));
app.get("/{*path}", (req, res) =>
  res.sendFile(path.resolve("frontend/dist/index.html")),
);
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const url = (process.env.ORIGIN = "http://127.0.0.1:" + server.address().port);
let browser;
try {
  browser = await chromium.launch({ channel: "msedge" });
  const errors = [];
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  const click = (p, name) => button(p, name).click();
  const go = (p, name) =>
    p.getByRole("navigation").getByRole("link", { name, exact: true }).click();
  const see = (p, text) => p.getByText(text, { exact: true }).first().waitFor();
  const fill = (p, label, value) =>
    p.getByLabel(label, { exact: true }).fill(value);
  const fit = async (p) =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  async function account(username, width) {
    const p = await browser.newPage({ viewport: { width, height: 850 } });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.on("requestfailed", (r) => errors.push(r.url()));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.goto(url);
    await click(p, "Create account");
    await fill(p, "Display name", username);
    await fill(p, "Username", username);
    async function credentials() {
      await fill(p, "Email address", username + "@example.invalid");
      await fill(p, "Password", "FixtureOnly123");
    }
    await credentials();
    await fill(p, "Confirm password", "FixtureOnly123");
    await fit(p);
    await click(p, "Create account");
    await click(p, "Logout");
    await credentials();
    await click(p, "Sign in");
    await see(p, "Community feed");
    return p;
  }
  const a = await account("fixture_a", 1366);
  await go(a, "Settings");
  await fill(a, "Biography", "Test biography");
  await click(a, "Save changes");
  await see(a, "Test biography");
  await go(a, "Home");
  await fill(a, "Post text", "Fixture database notes");
  await click(a, "Post");
  await see(a, "Fixture database notes");
  await fit(a);
  const b = await account("fixture_b", 390);
  await go(b, "Discover");
  await fill(b, "Search", "fixture_a");
  await click(b, "Submit search");
  await b.locator("main .person").first().click();
  await click(b, "Follow");
  await see(b, "1 followers");
  await click(b, "1 followers");
  await see(b, "@fixture_b");
  await go(b, "Following");
  await see(b, "Fixture database notes");
  assert.equal(await button(b, "Edit post").count(), 0);
  assert.equal(
    (
      await b.request.delete(url + "/api/posts/1", {
        headers: { Origin: url, "X-Connectly": "1" },
      })
    ).status(),
    404,
  );
  await click(b, "0 Like");
  await see(b, "1 Unlike");
  await b.getByText("0 Comments").click();
  await fill(b, "Comment", "Fixture reply");
  await click(b, "Comment");
  await see(b, "1 Comments");
  await b.reload();
  await see(b, "Fixture reply");
  await see(b, "1 Unlike");
  await fit(b);
  await go(a, "Notifications");
  await a.locator(".notice").nth(2).waitFor();
  await click(a, "Mark all as read");
  await button(a, "Mark read").first().waitFor({ state: "hidden" });
  await a.locator(".notice a").first().click();
  await see(a, "Fixture reply");
  await click(a, "Edit post");
  await fill(a, "Post text", "Revised fixture");
  await click(a, "Save");
  await see(a, "Revised fixture");
  await b.reload();
  await see(b, "Revised fixture");
  await click(b, "1 Unlike");
  await see(b, "0 Like");
  b.on("dialog", (dialog) => dialog.accept());
  await click(b, "Delete comment");
  await see(b, "0 Comments");
  await b.locator("article .person").first().click();
  await click(b, "Unfollow");
  await see(b, "0 followers");
  a.on("dialog", (dialog) => dialog.accept());
  await click(a, "Delete post");
  await see(a, "Community feed");
  await see(a, "No posts yet. Share the first update.");
  await go(b, "Discover");
  await click(b, "AI Discover");
  await click(b, "Python basics");
  await click(b, "Submit search");
  await see(b, "No relevant posts found.");
  await fit(b);
  for (const model of ["post", "comment", "follow", "like", "notification"])
    assert.equal(await db[model].count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Edge desktop and mobile workflows passed. No console or network errors.",
  );
} finally {
  await browser?.close();
  server.close();
  await cleanup(db);
}
