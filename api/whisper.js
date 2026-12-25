import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { hashFormat, verifyPassword } from "../server/password.js";

const prefix = "mmyz:{tree}:";
const states = ["pending", "approved", "hidden"];
const indexes = ["all", ...states];
const keys = ["records", "status", ...indexes].map((k) => prefix + k);
const ttl = 1800;
const token = () => randomBytes(32).toString("hex");
const digest = (key, value) =>
  createHmac("sha256", key).update(value).digest("hex");
const idPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

// KEYS 1–6 are the records, status, all, pending, approved and hidden indexes.
// Data stays in ARGV. All keys share one Redis cluster slot.
const quota = `
local function allowed(key,maximum,period)
 local n=redis.call('INCR',key)
 if n==1 then redis.call('EXPIRE',key,period) end
 return n<=maximum
end
`;
const save =
  quota +
  `
if not allowed(KEYS[7],4,600) then return 429 end
if redis.call('ZCARD',KEYS[3])>=5000 or redis.call('ZCARD',KEYS[4])>=500 then return 507 end
if not redis.call('SET',KEYS[8],'1','NX','EX',600) then return 429 end
if not allowed(KEYS[9],40,3600) then return 429 end
redis.call('HSET',KEYS[1],ARGV[1],ARGV[2])
redis.call('HSET',KEYS[2],ARGV[1],'pending')
redis.call('ZADD',KEYS[3],ARGV[3],ARGV[1])
redis.call('ZADD',KEYS[4],ARGV[3],ARGV[1])
return 201`;
const loginLimit =
  quota +
  `
if not allowed(KEYS[1],5,900) then return 0 end
if not allowed(KEYS[2],40,900) then return 0 end
return 1`;
const sessionCheck = `
if redis.call('EXISTS',KEYS[7])~=1 then return 401 end
`;
const list = `
local idx=KEYS[tonumber(ARGV[1])]
local size=tonumber(ARGV[2])
local total=redis.call('ZCARD',idx)
local page=math.min(tonumber(ARGV[3]),math.max(1,math.ceil(total/size)))
local result={page,total}
if ARGV[4]=='admin' then
 table.insert(result,redis.call('ZCARD',KEYS[3]))
 table.insert(result,redis.call('ZCARD',KEYS[4]))
 table.insert(result,redis.call('TTL',KEYS[7]))
end
for _,id in ipairs(redis.call('ZREVRANGE',idx,(page-1)*size,page*size-1)) do
 local state=redis.call('HGET',KEYS[2],id)
 if state and (ARGV[4]=='admin' or state=='approved') then
  local record=redis.call('HGET',KEYS[1],id)
  if record then
   table.insert(result,state)
   table.insert(result,record)
  end
 end
end
return result`;
const change =
  sessionCheck +
  `
local id=ARGV[1]
local old=redis.call('HGET',KEYS[2],id)
if not old then return 404 end
local dest=ARGV[2]
if dest=='pending' and old~='hidden' then return 409 end
if dest=='pending' and redis.call('ZCARD',KEYS[4])>=500 then return 507 end
local score=redis.call('ZSCORE',KEYS[3],id)
if not score then return 404 end
local slots={pending=4,approved=5,hidden=6}
redis.call('ZREM',KEYS[slots[old]],id)
if dest=='delete' then
 redis.call('ZREM',KEYS[3],id)
 redis.call('HDEL',KEYS[1],id)
 redis.call('HDEL',KEYS[2],id)
else
 redis.call('HSET',KEYS[2],id,dest)
 redis.call('ZADD',KEYS[slots[dest]],score,id)
end
return 200`;

async function read(req) {
  if (Number(req.headers["content-length"]) > 4096) return 413;
  try {
    if (req.body !== undefined)
      return Buffer.byteLength(JSON.stringify(req.body)) > 4096
        ? 413
        : req.body;
    let size = 0;
    const parts = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 4096) return 413;
      parts.push(chunk);
    }
    return JSON.parse(Buffer.concat(parts).toString());
  } catch {
    return 400;
  }
}
export default async function handler(req, res) {
  const env = process.env,
    h = req.headers;
  function reply(code, body = {}) {
    res.writeHead(code, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(JSON.stringify(body));
  }
  try {
    if (req.method !== "POST") return reply(405);
    const local = !env.VERCEL && /^(localhost|127\.0\.0\.1):\d+$/.test(h.host);
    if (!local && !env.SITE_URL?.startsWith("https://")) return reply(503);
    const origin = local ? "http://" + h.host : new URL(env.SITE_URL).origin;
    if (h.origin !== origin || h["x-mmyz-tree"] !== "1") return reply(403);
    if (!/^application\/json(?:;|$)/i.test(h["content-type"]))
      return reply(415);
    const data = await read(req);
    if (data === 413) return reply(413);
    if (!data || typeof data !== "object" || Array.isArray(data))
      return reply(400);
    const { action } = data;
    const only = (...fields) =>
      Object.keys(data).every((k) => k === "action" || fields.includes(k));
    const {
      UPSTASH_REDIS_REST_URL: url,
      UPSTASH_REDIS_REST_TOKEN: auth,
      RATE_SECRET: rate,
      ADMIN_SESSION_SECRET: secret,
      ADMIN_PASSWORD_HASH: hash,
    } = env;
    if (
      !/^https:\/\/[a-z0-9.-]+\.upstash\.io\/?$/i.test(url) ||
      !auth ||
      !rate ||
      rate.length < 32
    )
      return reply(503);
    async function db(...args) {
      const r = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + auth,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(args),
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw Error();
      const result = await r.json();
      if (result.error || result.result == null) throw Error();
      return result.result;
    }
    const run = (script, ids, ...args) =>
      db("EVAL", script, ids.length, ...ids, ...args);
    function client() {
      const ip = local
        ? req.socket.remoteAddress
        : h["x-vercel-forwarded-for"]?.split(",")[0].trim();
      return isIP(ip || "") ? digest(rate, ip) : null;
    }
    if (action === "submit") {
      const { message, name = "", website = "" } = data;
      if (
        !only("message", "name", "website") ||
        website !== "" ||
        typeof name !== "string" ||
        typeof message !== "string" ||
        name.length > 48 ||
        message.length > 500 ||
        /\p{Cc}/u.test(name) ||
        /\p{Cc}/u.test(message.replace(/[\r\n\t]/g, ""))
      )
        return reply(400);
      const normalized = message
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\p{Cf}/gu, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!normalized) return reply(400);
      const who = client();
      if (!who) return reply(503);
      const id = randomUUID(),
        created = Date.now();
      const record = {
        id,
        name: name.trim(),
        message: message.trim(),
        created,
      };
      const code = await run(
        save,
        [
          ...keys,
          prefix + "ip:" + who,
          prefix + "dup:" + digest(rate, normalized),
          prefix + "hour",
        ],
        id,
        JSON.stringify(record),
        String(created),
      );
      if (code === 201) return reply(201, { saved: true });
      return reply([429, 507].includes(code) ? code : 502);
    }
    const admin = action !== "public";
    let sessionKey, csrf;
    if (admin) {
      if (
        !hashFormat.test(hash) ||
        !secret ||
        secret.length < 32 ||
        secret === rate
      )
        return reply(503);
      const cookie = local ? "mmyz_admin" : "__Host-mmyz_admin";
      function setCookie(value, age) {
        res.setHeader(
          "Set-Cookie",
          cookie +
            "=" +
            value +
            "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
            age +
            (local ? "" : "; Secure"),
        );
      }
      const sessionId = (value) =>
        prefix + "session:" + digest(secret, hash + ":" + value);
      if (action === "login") {
        if (
          !only("password") ||
          typeof data.password !== "string" ||
          !data.password ||
          data.password.length > 128
        )
          return reply(400);
        const who = client();
        if (!who) return reply(503);
        if (
          (await run(loginLimit, [
            prefix + "login:" + who,
            prefix + "login-total",
          ])) !== 1
        )
          return reply(429);
        if (!(await verifyPassword(data.password, hash))) return reply(401);
        const value = token();
        if ((await db("SET", sessionId(value), "1", "EX", ttl)) !== "OK")
          return reply(502);
        setCookie(value, ttl);
        return reply(200, { authenticated: true });
      }
      const value = h.cookie
        ?.split(/;\s*/)
        .find((p) => p.startsWith(cookie + "="))
        ?.slice(cookie.length + 1);
      if (!/^[a-f0-9]{64}$/.test(value)) return reply(401);
      sessionKey = sessionId(value);
      csrf = digest(secret, "csrf:" + value);
      if (action !== "admin") {
        if (h["x-tree-csrf"] !== csrf) return reply(403);
        if (action === "logout") {
          if (!only()) return reply(400);
          const removed = await db("DEL", sessionKey);
          setCookie("", 0);
          return reply(removed === 1 ? 200 : 401);
        }
        const { id } = data;
        if (typeof id !== "string" || !idPattern.test(id)) return reply(400);
        if (action === "delete") {
          if (!only("id", "confirm") || data.confirm !== id) return reply(400);
        } else if (!states.includes(action) || !only("id")) return reply(400);
        const code = await run(change, [...keys, sessionKey], id, action);
        return reply([200, 401, 404, 409, 507].includes(code) ? code : 502);
      }
    }
    const page = data.page ?? 1;
    const filter = admin ? (data.filter ?? "all") : "approved";
    if (
      !only(...(admin ? ["page", "filter"] : ["page"])) ||
      !Number.isInteger(page) ||
      page < 1 ||
      page > 5000 ||
      !indexes.includes(filter)
    )
      return reply(400);
    const size = admin ? 8 : 6;
    const rows = await run(
      admin ? sessionCheck + list : list,
      admin ? [...keys, sessionKey] : keys,
      String(indexes.indexOf(filter) + 3),
      String(size),
      String(page),
      action,
    );
    if (rows === 401) return reply(401);
    if (!Array.isArray(rows) || rows.length < (admin ? 5 : 2))
      return reply(502);
    const [current, total] = rows.splice(0, 2);
    const extra = admin
      ? {
          total: rows.shift(),
          pending: rows.shift(),
          remaining: rows.shift(),
          csrf,
        }
      : {};
    const messages = [];
    for (let i = 0; i < rows.length; i += 2) {
      if (!admin && rows[i] !== "approved") continue;
      const { id, name, message, created } = JSON.parse(rows[i + 1]);
      messages.push({
        id,
        name: name || "Anonymous",
        message,
        created,
        status: rows[i],
      });
    }
    return reply(200, {
      messages,
      page: current,
      pages: Math.max(1, Math.ceil(total / size)),
      ...extra,
    });
  } catch {
    return reply(502);
  }
}
