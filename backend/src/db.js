import "dotenv/config";
import { PrismaClient } from "@prisma/client";
export const db = new PrismaClient();
export const profile = {
  id: true,
  name: true,
  username: true,
  bio: true,
  createdAt: true,
};
export function cards(userId) {
  return {
    user: { select: profile },
    _count: { select: { comments: true, likes: true } },
    likes: { where: { userId }, select: { id: true } },
  };
}
export const fail = (status, message) => {
  throw Object.assign(new Error(message), { status, public: true });
};
