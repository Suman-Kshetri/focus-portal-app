import type { RequestHandler } from "express";
import type { VoteTargetType } from "./vote.model.js";
import { voteRepository } from "./vote.repository.js";

type Post = { id: string; votesScore: number; upvotes?: number; downvotes?: number };

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

const isPost = (value: unknown): value is Post => {
  const post = value as Partial<Post> | null;
  return (
    typeof post?.id === "string" && OBJECT_ID.test(post.id) && typeof post.votesScore === "number"
  );
};

/** Posts in a response payload: a single object or a `{ items }` page. */
const postsIn = (data: unknown): Post[] => {
  const items = (data as { items?: unknown } | null)?.items;
  return (Array.isArray(items) ? items : [data]).filter(isPost);
};

/** Adds `upvotes` and `downvotes` to every question or answer the wrapped router returns. */
export const attachVoteCounts =
  (resolveType: (path: string) => VoteTargetType): RequestHandler =>
  (req, res, next) => {
    const send = res.json.bind(res);
    // Read now: req.path changes as nested routers match.
    const targetType = resolveType(req.path);

    res.json = (body: unknown) => {
      if (res.statusCode >= 300) return send(body);

      // Same serialization Express would apply, so documents and ObjectIds become plain values.
      const plain = JSON.parse(JSON.stringify(body ?? null)) as { data?: unknown } | null;
      const posts = postsIn(plain?.data);
      if (posts.length === 0) return send(body);

      voteRepository
        .countForTargets(
          targetType,
          posts.map((post) => post.id),
        )
        .then((counts) => {
          for (const post of posts) {
            const { upvotes, downvotes } = counts.get(post.id) ?? { upvotes: 0, downvotes: 0 };
            Object.assign(post, { upvotes, downvotes });
          }
          send(plain);
        })
        .catch((error) => {
          console.error("[votes] could not attach counts", error);
          send(body); // the app falls back to the net score
        });
      return res;
    };

    next();
  };
