import { writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { passwordHash } from "../server/password.js";
let input = "";
for await (const chunk of process.stdin) input += chunk;
const password = input.replace(/\r?\n$/, "");
if (
  password.trim().length < 14 ||
  password.length > 128 ||
  /[\r\n]/.test(password)
)
  throw Error("Use a single password of 14–128 characters.");
const secret = () => randomBytes(32).toString("hex");
const lines = [
  "UPSTASH_REDIS_REST_URL=",
  "UPSTASH_REDIS_REST_TOKEN=",
  "RATE_SECRET=" + secret(),
  "ADMIN_PASSWORD_HASH=" + (await passwordHash(password)),
  "ADMIN_SESSION_SECRET=" + secret(),
  "SITE_URL=https://mmyz.vercel.app",
  "",
];
writeFileSync(".env.local", lines.join("\n"), { flag: "wx", mode: 0o600 });
console.log("Created .env.local. Fill in the two private Upstash fields.");
