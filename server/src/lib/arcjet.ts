import arcjet, { tokenBucket, shield } from "@arcjet/node";
import config from "../config/env.js";

export const aj = arcjet({
  key: config.arcjet.key,
  characteristics: ["userId"],
  // No detectBot: a mobile app is a non-browser client and would be blocked as a bot
  rules: [
    shield({ mode: "LIVE" }),
    tokenBucket({ mode: "LIVE", refillRate: 10, interval: 10, capacity: 15 }),
  ],
});
