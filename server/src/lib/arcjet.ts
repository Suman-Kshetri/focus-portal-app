import arcjet, { tokenBucket, shield, detectBot } from "@arcjet/node";
import config from "../config/env.js";

if (!config.arcjet.key) {
  throw new Error("ARCJET_KEY is not set");
}

export const aj = arcjet({
  key: config.arcjet.key,
  // "userId" is a custom characteristic we pass on each protect() call
  characteristics: ["userId"],
  rules: [
    // protects against common attacks (SQL injection, XSS, etc.)
    shield({ mode: "LIVE" }),

    // block all bots except search engines
    detectBot({
      mode: "LIVE",
      allow: ["CATEGORY:SEARCH_ENGINE"],
    }),

    // token bucket rate limiting
    tokenBucket({
      mode: "LIVE",
      refillRate: 10, // tokens added per interval
      interval: 10, // seconds
      capacity: 15, // max tokens in bucket
    }),
  ],
});