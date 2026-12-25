import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
const options = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 };
export const hashFormat = /^s1:[a-f0-9]{32}:[a-f0-9]{64}$/;
export async function passwordHash(
  password,
  salt = randomBytes(16).toString("hex"),
) {
  const key = await derive(password, Buffer.from(salt, "hex"), 32, options);
  return "s1:" + salt + ":" + key.toString("hex");
}
export async function verifyPassword(password, stored) {
  if (!hashFormat.test(stored)) return false;
  const attempt = await passwordHash(password, stored.split(":")[1]);
  return timingSafeEqual(Buffer.from(attempt), Buffer.from(stored));
}
