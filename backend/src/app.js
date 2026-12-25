import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db, profile, cards, fail } from "./db.js";
import { schedule, status, discover } from "./ai/search.js";
const app = express();
export default app;
const limit = (limit) =>
  rateLimit({
    windowMs: 60000,
    limit,
    message: { error: "Too many requests. Try again in a minute." },
  });
const cookie = "connectly_sid";
const digest = (value) => createHash("sha256").update(value).digest("hex");
const options = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};
const id = z.coerce.number().int().positive().max(2147483647);
const string = (max) => z.string().trim().min(1).max(max);
const name = string(50);
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .refine((p) => Buffer.byteLength(p) <= 72, "Maximum 72 password bytes"),
});
const registration = credentials
  .extend({
    name,
    username: string(24)
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,24}$/, "Use 3–24 letters, numbers or underscores"),
    confirmation: z.string(),
  })
  .refine((d) => d.password === d.confirmation, "Passwords must match");
app.use(helmet(), cookieParser(), express.json({ limit: "16kb" }));
const api = express.Router();
app.use("/api", api);
api.use((req, res, next) => {
  if (
    req.method !== "GET" &&
    (req.get("origin") !== process.env.ORIGIN || req.get("X-Connectly") !== "1")
  )
    fail(403, "Request origin rejected");
  next();
});
api.post(["/register", "/login"], limit(15), async (req, res) => {
  const register = req.path === "/register";
  const { email, password, username, name } = (
    register ? registration : credentials
  ).parse(req.body);
  let user;
  if (register)
    user = await db.user.create({
      data: {
        name,
        username,
        email,
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
  else {
    user = await db.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash)))
      fail(401, "Incorrect email or password");
  }
  const token = randomBytes(32).toString("hex");
  const maxAge = 604800000;
  await db.session.deleteMany({
    where: {
      OR: [
        { expires: { lt: new Date() } },
        { token: digest(req.cookies[cookie] || "") },
      ],
    },
  });
  await db.session.create({
    data: {
      token: digest(token),
      userId: user.id,
      expires: new Date(Date.now() + maxAge),
    },
  });
  res
    .cookie(cookie, token, { ...options, maxAge })
    .status(register ? 201 : 200)
    .json({ id: user.id });
});
api.use(async (req, res, next) => {
  const session = await db.session.findUnique({
    where: { token: digest(req.cookies[cookie] || "") },
    include: { user: { select: profile } },
  });
  if (req.path === "/session" && req.method === "GET")
    return res.json(
      session && session.expires > new Date() ? session.user : null,
    );
  if (!session || session.expires <= new Date()) fail(401, "Please sign in");
  req.uid = session.userId;
  req.session = session;
  next();
});
api.get("/me", (req, res) => res.json(req.session.user));
api.post("/logout", async (req, res) => {
  await db.session.deleteMany({ where: { id: req.session.id } });
  res.clearCookie(cookie, options).json({});
});
api.patch("/me", async (req, res) =>
  res.json(
    await db.user.update({
      where: { id: req.uid },
      data: z
        .strictObject({ name, bio: z.string().trim().max(240) })
        .parse(req.body),
      select: profile,
    }),
  ),
);
api.get("/users", async (req, res) => {
  const contains = string(100).parse(req.query.q);
  res.json(
    await db.user.findMany({
      where: { OR: [{ name: { contains } }, { username: { contains } }] },
      select: profile,
      take: 30,
    }),
  );
});
api.get("/users/:id", async (req, res) =>
  res.json(
    await db.user.findUniqueOrThrow({
      where: { id: id.parse(req.params.id) },
      select: {
        ...profile,
        _count: { select: { posts: true, followers: true, following: true } },
        followers: { where: { actorId: req.uid }, select: { id: true } },
      },
    }),
  ),
);
for (const list of ["followers", "following"]) {
  api.get("/users/:id/" + list, async (req, res) => {
    const followers = list === "followers";
    res.json(
      await db.user.findMany({
        where: {
          [followers ? "following" : "followers"]: {
            some: {
              [followers ? "targetId" : "actorId"]: id.parse(req.params.id),
            },
          },
        },
        select: profile,
      }),
    );
  });
}
api.get("/posts", async (req, res) => {
  const { before, author, q, following } = z
    .object({
      before: id.optional(),
      author: id.optional(),
      q: string(300).optional(),
      following: z.literal("1").optional(),
    })
    .parse(req.query);
  res.json(
    await db.post.findMany({
      where: {
        id: { lt: before },
        userId: author,
        text: { contains: q },
        user: following
          ? { followers: { some: { actorId: req.uid } } }
          : undefined,
      },
      orderBy: { id: "desc" },
      take: 15,
      include: cards(req.uid),
    }),
  );
});
api.get("/posts/:id", async (req, res) =>
  res.json(
    await db.post.findUniqueOrThrow({
      where: { id: id.parse(req.params.id) },
      include: {
        ...cards(req.uid),
        comments: {
          orderBy: { id: "asc" },
          include: { user: { select: profile } },
        },
      },
    }),
  ),
);
const content = (req, max = 1500) => string(max).parse(req.body?.text);
api.post("/posts", async (req, res) => {
  const post = await db.post.create({
    data: { text: content(req), userId: req.uid },
  });
  schedule();
  res.status(201).json(post);
});
api.patch("/posts/:id", async (req, res) => {
  const postId = id.parse(req.params.id);
  const [, post] = await db.$transaction([
    db.postEmbedding.deleteMany({ where: { postId } }),
    db.post.update({
      where: { id: postId, userId: req.uid },
      data: { text: content(req) },
    }),
  ]);
  schedule();
  res.json(post);
});
for (const model of ["post", "comment"]) {
  api.delete("/" + model + "s/:id", async (req, res) => {
    await db[model].delete({
      where: { id: id.parse(req.params.id), userId: req.uid },
    });
    res.json({});
  });
}
async function notify(tx, data) {
  if (data.actorId !== data.targetId)
    await tx.notification.upsert({
      where: { key: data.key },
      create: data,
      update: {},
    });
}
for (const kind of ["like", "follow"]) {
  const follow = kind === "follow";
  const path = (follow ? "/users" : "/posts") + "/:id/" + kind;
  for (const method of ["put", "delete"]) {
    api[method](path, async (req, res) => {
      const resource = id.parse(req.params.id),
        actorId = req.uid;
      if (follow && resource === actorId) fail(400, "Cannot follow yourself");
      const pair = follow
        ? { actorId, targetId: resource }
        : { userId: actorId, postId: resource };
      const key = [kind, actorId, resource].join("-");
      await db.$transaction(async (tx) => {
        if (method === "delete") {
          await tx[kind].deleteMany({ where: pair });
          await tx.notification.deleteMany({ where: { key } });
          return;
        }
        await tx[kind].upsert({
          where: { [follow ? "actorId_targetId" : "userId_postId"]: pair },
          create: pair,
          update: {},
        });
        const targetId = follow
          ? resource
          : (await tx.post.findUniqueOrThrow({ where: { id: resource } }))
              .userId;
        await notify(tx, { actorId, targetId, kind, key, postId: pair.postId });
      });
      res.json({});
    });
  }
}
api.post("/posts/:id/comments", async (req, res) => {
  const postId = id.parse(req.params.id),
    actorId = req.uid;
  const comment = await db.$transaction(async (tx) => {
    const post = await tx.post.findUniqueOrThrow({ where: { id: postId } });
    const comment = await tx.comment.create({
      data: { postId, userId: actorId, text: content(req, 500) },
    });
    await notify(tx, {
      actorId,
      targetId: post.userId,
      kind: "comment",
      key: "comment-" + comment.id,
      postId,
      commentId: comment.id,
    });
    return comment;
  });
  res.status(201).json(comment);
});
api.get("/notifications", async (req, res) =>
  res.json(
    await db.notification.findMany({
      where: { targetId: req.uid },
      orderBy: { id: "desc" },
      include: { actor: { select: profile } },
    }),
  ),
);
api.patch("/notifications/:id", async (req, res) =>
  res.json(
    await db.notification.updateMany({
      where: {
        targetId: req.uid,
        id: req.params.id === "all" ? undefined : id.parse(req.params.id),
      },
      data: { read: true },
    }),
  ),
);
api.get("/ai", async (req, res) => res.json(await status()));
api.post("/discover", limit(8), async (req, res) =>
  res.json(
    await discover(
      string(300).parse(req.body?.q),
      req.uid,
      req.body.author === undefined ? undefined : id.parse(req.body.author),
    ),
  ),
);
api.use((req, res) => res.status(404).json({ error: "Unknown endpoint" }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof z.ZodError)
    return res.status(400).json({ error: err.issues[0].message });
  if (err.public) return res.status(err.status).json({ error: err.message });
  const [code, error] = {
    P2002: [409, "Email or username already registered"],
    P2025: [404, "Record unavailable"],
    P2003: [404, "Record unavailable"],
    413: [413, "Request too large"],
    400: [400, "Malformed request"],
  }[err.code || err.status] || [500, "Could not complete request"];
  res.status(code).json({ error });
});
