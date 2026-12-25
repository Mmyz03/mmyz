import { createHmac } from "node:crypto";
import { isIP } from "node:net";
const recipient = "mohammadmayiz9060@gmail.com";
const script = `local n = redis.call('INCR',KEYS[1])
if n == 1 then redis.call('EXPIRE',KEYS[1],600) end
if n > 4 then return 0 end
if not redis.call('SET',KEYS[2],'1','NX','EX',600) then return 0 end
local total=redis.call('INCR',KEYS[3])
if total==1 then redis.call('EXPIRE',KEYS[3],3600) end
if total>40 then return 0 end
return 1`;
export default async function handler(req, res) {
  const env = process.env;
  function reply(code) {
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify({ accepted: code === 200 }));
  }
  try {
    if (req.method !== "POST") return reply(405);
    const local =
      !env.VERCEL &&
      /^localhost:\d+$|^127\.0\.0\.1:\d+$/.test(req.headers.host);
    if (!local && !env.SITE_URL?.startsWith("https://")) return reply(503);
    const origin = local
      ? "http://" + req.headers.host
      : new URL(env.SITE_URL).origin;
    if (req.headers.origin !== origin) return reply(403);
    if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"]))
      return reply(415);
    if (Number(req.headers["content-length"]) > 4096) return reply(413);
    let data;
    try {
      if (req.body !== undefined) {
        data = req.body;
        if (Buffer.byteLength(JSON.stringify(data)) > 4096) return reply(413);
      } else {
        let size = 0;
        const parts = [];
        for await (const part of req) {
          size += part.length;
          if (size > 4096) return reply(413);
          parts.push(part);
        }
        data = JSON.parse(Buffer.concat(parts).toString());
      }
    } catch {
      return reply(400);
    }
    if (
      typeof data?.message !== "string" ||
      data.message.length > 500 ||
      (data.website !== undefined && data.website !== "") ||
      Object.keys(data).some((k) => !["message", "website"].includes(k))
    )
      return reply(400);
    const message = data.message.trim();
    if (
      !message.replace(/[\s\p{Cf}]/gu, "") ||
      /[\p{Cc}]/u.test(message.replace(/[\r\n\t]/g, ""))
    )
      return reply(400);
    const {
      RESEND_API_KEY: key,
      WHISPER_FROM_EMAIL: from,
      UPSTASH_REDIS_REST_URL: url,
      UPSTASH_REDIS_REST_TOKEN: token,
      RATE_SECRET: secret,
    } = env;
    const ip = local
      ? req.socket.remoteAddress
      : req.headers["x-vercel-forwarded-for"]?.split(",")[0].trim();
    if (
      !key ||
      !from ||
      !/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(from) ||
      env.WHISPER_RECIPIENT_EMAIL !== recipient ||
      !url ||
      !/^https:\/\/[a-z0-9.-]+\.upstash\.io\/?$/i.test(url) ||
      !token ||
      !secret ||
      secret.length < 32 ||
      !isIP(ip || "")
    )
      return reply(503);
    const hash = (s) => createHmac("sha256", secret).update(s).digest("hex");
    const post = (endpoint, bearer, body) =>
      fetch(endpoint, {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: "Bearer " + bearer,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      });
    const limit = await post(url, token, [
      "EVAL",
      script,
      3,
      "mmyz:ip:" + hash(ip),
      "mmyz:note:" +
        hash(
          message
            .normalize("NFKC")
            .toLowerCase()
            .replace(/\p{Cf}/gu, "")
            .replace(/\s+/g, " ")
            .trim(),
        ),
      "mmyz:total",
    ]);
    if (!limit.ok) return reply(502);
    const { result, error } = await limit.json();
    if (error) return reply(502);
    if (result !== 1) return reply(result === 0 ? 429 : 502);
    const mail = await post("https://api.resend.com/emails", key, {
      from,
      to: [recipient],
      subject: "mmyz — A New Whisper Tree Note",
      text: "mmyz\n" + new Date().toISOString() + "\n\n" + message,
    });
    if (!mail.ok) return reply(502);
    const accepted = await mail.json();
    return reply(
      !accepted.error && typeof accepted.id === "string" && accepted.id.trim()
        ? 200
        : 502,
    );
  } catch {
    return reply(502);
  }
}
