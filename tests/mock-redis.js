import { LuaFactory } from "wasmoon";
import { randomBytes } from "node:crypto";
import { passwordHash } from "../server/password.js";
export async function mockRedis() {
  const engine = await new LuaFactory().createEngine();
  const secret = () => randomBytes(32).toString("hex");
  const password = secret(),
    url = "https://mock.upstash.io";
  Object.assign(process.env, {
    UPSTASH_REDIS_REST_URL: url,
    UPSTASH_REDIS_REST_TOKEN: secret(),
    RATE_SECRET: secret(),
    ADMIN_PASSWORD_HASH: await passwordHash(password),
    ADMIN_SESSION_SECRET: secret(),
    SITE_URL: "https://mmyz.vercel.app",
  });
  const original = globalThis.fetch;
  const store = new Map(),
    expiration = new Map();
  const mock = {
    password,
    now: 0,
    offline: false,
    store,
    close() {
      globalThis.fetch = original;
      engine.global.close();
    },
  };
  function command(cmd, key, a, b, c, d) {
    if (expiration.get(key) <= mock.now) {
      store.delete(key);
      expiration.delete(key);
    }
    const v = store.get(key);
    switch (cmd) {
      case "INCR":
        store.set(key, (v || 0) + 1);
        return store.get(key);
      case "EXPIRE":
        expiration.set(key, mock.now + a);
        return 1;
      case "TTL":
        return expiration.get(key) - mock.now;
      case "SET":
        if (b === "NX" && v) return false;
        expiration.set(key, mock.now + (d ?? c));
        store.set(key, a);
        return "OK";
      case "DEL":
        return Number(store.delete(key));
      case "EXISTS":
        return Number(store.has(key));
      case "HSET":
      case "ZADD":
        if (!v) store.set(key, new Map());
        store.get(key).set(cmd === "HSET" ? a : b, cmd === "HSET" ? b : a);
        return 1;
      case "ZCARD":
        return v?.size || 0;
      case "ZREM":
      case "HDEL":
        return Number(v?.delete(a) || false);
      case "HGET":
      case "ZSCORE":
        return v?.get(a) ?? false;
      case "ZREVRANGE":
        return [...(v || [])]
          .sort(([i, x], [j, y]) => y - x || j.localeCompare(i))
          .slice(a, b + 1)
          .map(([id]) => id)
          .join(",");
      default:
        throw Error(cmd);
    }
  }
  engine.global.set("command", command);
  engine.doStringSync(`
 redis={call=function(cmd,...)
 local value=command(cmd,...)
 if cmd~='ZREVRANGE' then return value end
 local ids={}
 for id in string.gmatch(value,"[^,]+") do table.insert(ids,id) end
 return ids end}`);
  globalThis.fetch = async (input, opts) => {
    if (input !== url) return original(input, opts);
    if (mock.offline) return new Response(null, { status: 503 });
    const [cmd, script, count, ...args] = JSON.parse(opts.body);
    if (cmd !== "EVAL")
      return Response.json({ result: command(cmd, script, count, ...args) });
    const names = args.map((value, i) => {
      engine.global.set("a" + i, value);
      return "a" + i;
    });
    const result = engine.doStringSync(
      "KEYS={" +
        names.slice(0, count) +
        "}; ARGV={" +
        names.slice(count) +
        "}; " +
        script,
    );
    return Response.json({ result });
  };
  return mock;
}
