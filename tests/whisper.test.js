import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { LuaFactory } from "wasmoon";
import handler from "../api/whisper.js";

// Real HTTP handler and production Lua. The Redis commands, clock and both
// outbound REST transports are local doubles. This test cannot send mail.
test("Whisper HTTP integration with production Lua and mock services", async (t) => {
  const origin = "https://mmyz.vercel.app",
    recipient = "mohammadmayiz9060@gmail.com";
  const settings = {
    SITE_URL: origin,
    VERCEL: "1",
    RESEND_API_KEY: "mock",
    WHISPER_FROM_EMAIL: "onboarding@resend.dev",
    WHISPER_RECIPIENT_EMAIL: recipient,
    UPSTASH_REDIS_REST_URL: "https://mock.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "mock",
    RATE_SECRET: "x".repeat(32),
  };
  Object.assign(process.env, settings);
  const engine = await new LuaFactory().createEngine();
  const redis = new Map(),
    emails = [];
  let now = 0,
    failure = "";
  function call(command, key, ...args) {
    if (redis.get(key)?.expiry <= now) redis.delete(key);
    const entry = redis.get(key) ?? { value: 0, expiry: Infinity };
    if (command === "INCR") {
      redis.set(key, entry);
      return ++entry.value;
    }
    if (command === "EXPIRE") {
      entry.expiry = now + args[0];
      return 1;
    }
    assert.deepEqual([command, ...args], ["SET", "1", "NX", "EX", 600]);
    if (redis.has(key)) return false;
    redis.set(key, { value: 1, expiry: now + args[3] });
    return "OK";
  }
  engine.global.set("command", call);
  const httpFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(opts.headers.Authorization, "Bearer mock");
    const data = JSON.parse(opts.body);
    if (url === settings.UPSTASH_REDIS_REST_URL) {
      if (failure === "redis")
        return Response.json({ error: "internal details" });
      const [action, script, n, ...keys] = data;
      assert.equal(action, "EVAL");
      assert.equal(n, 3);
      assert.match(keys[0], /^mmyz:ip:[a-f0-9]{64}$/);
      assert.match(keys[1], /^mmyz:note:[a-f0-9]{64}$/);
      engine.global.set("ipKey", keys[0]);
      engine.global.set("noteKey", keys[1]);
      engine.global.set("totalKey", keys[2]);
      const result = engine.doStringSync(
        "local redis={call=command}; local KEYS={ipKey,noteKey,totalKey}; " +
          script,
      );
      return Response.json({ result });
    }
    assert.equal(url, "https://api.resend.com/emails");
    if (failure === "timeout") throw Error("internal details");
    if (failure === "reject")
      return Response.json({ error: "internal details" }, { status: 403 });
    if (failure === "invalid") return Response.json({ id: true });
    emails.push(data);
    return Response.json({ id: "mock-accepted" });
  });
  const server = createServer(handler).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    engine.global.close();
  });
  const endpoint = "http://127.0.0.1:" + server.address().port + "/api/whisper";
  async function post(message, ip = 1, headers = {}, raw) {
    const res = await httpFetch(endpoint, {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "x-vercel-forwarded-for": "192.0.2." + ip,
        ...headers,
      },
      body: raw ?? JSON.stringify({ message, website: "" }),
    });
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.deepEqual(await res.json(), { accepted: res.status === 200 });
    return res.status;
  }
  await t.test("validation, origin, size and no relay", async () => {
    assert.equal(
      await post("valid", 1, { origin: "https://elsewhere.example" }),
      403,
    );
    assert.equal(await post("test", 1, { "content-type": "text/plain" }), 415);
    assert.equal(await post("test", 1, {}, '{"message":'), 400);
    assert.equal(await post("x".repeat(4097)), 413);
    for (const message of [" ", "\u200b", "x".repeat(501), "a\u0000b"])
      assert.equal(await post(message), 400);
    for (const extra of [
      { from: "evil@example.org" },
      { website: "robot" },
      { website: false },
      { to: "elsewhere@example.org" },
      { subject: "modified" },
    ])
      assert.equal(
        await post("", 1, {}, JSON.stringify({ message: "hello", ...extra })),
        400,
      );
    assert.equal(redis.size, 0);
  });
  await t.test(
    "missing configuration and failed providers never report success",
    async () => {
      for (const key of Object.keys(settings).filter((k) => k !== "VERCEL")) {
        process.env[key] = "";
        assert.equal(await post("valid"), 503, key);
        process.env[key] = settings[key];
      }
      assert.equal(
        await post("test", 1, { "x-vercel-forwarded-for": "" }),
        503,
      );
      for (failure of ["redis", "timeout", "reject", "invalid"])
        assert.equal(await post(failure, 2), 502);
      failure = "";
      assert.equal(emails.length, 0);
    },
  );
  await t.test(
    "anonymous envelope, duplicate suppression, expiry and per-client cap",
    async () => {
      redis.clear();
      assert.equal(await post("Hello world"), 200);
      assert.deepEqual(Object.keys(emails[0]).sort(), [
        "from",
        "subject",
        "text",
        "to",
      ]);
      assert.deepEqual(emails[0].to, [recipient]);
      assert.equal(emails[0].subject, "mmyz — A New Whisper Tree Note");
      assert.equal(emails[0].from, settings.WHISPER_FROM_EMAIL);
      assert.match(emails[0].text, /^mmyz\n[0-9T:.Z-]+\n\nHello world$/);
      assert.equal(await post(" HELLO   world ", 3), 429);
      assert.equal(await post("a".repeat(500)), 200);
      assert.equal(await post("three"), 200);
      assert.equal(await post("four"), 200);
      assert.equal(await post("five"), 429);
      now += 601;
      assert.equal(await post("Hello world"), 200);
      assert.equal(emails.length, 5);
    },
  );
  await t.test(
    "concurrent duplicate and global hourly cap across clients",
    async () => {
      redis.clear();
      const results = await Promise.all([post("same", 8), post("same", 9)]);
      assert.deepEqual(results.sort(), [200, 429]);
      for (let i = 1; i < 40; i++)
        assert.equal(await post("note " + i, i), 200);
      assert.equal(await post("over cap", 41), 429);
      now += 3601;
      assert.equal(await post("new hour", 41), 200);
    },
  );
});
