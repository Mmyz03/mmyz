import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import handler from "../api/whisper.js";
import { mockRedis } from "./mock-redis.js";
test("HTTP handler and production Lua with a simulated Redis clock and command store", async (t) => {
  const db = await mockRedis();
  process.env.VERCEL = "1";
  const server = createServer(handler).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    db.close();
  });
  const url = "http://127.0.0.1:" + server.address().port;
  const ip = "192.0.2.1";
  const post = async (body, status = 200, extra = {}) => {
    const r = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: process.env.SITE_URL,
        "x-mmyz-tree": "1",
        "x-vercel-forwarded-for": ip,
        ...extra,
      },
      body: JSON.stringify(body),
    });
    assert.equal(
      r.status,
      status,
      body.action + " returned " + r.status + " expected " + status,
    );
    assert.match(r.headers.get("cache-control"), /no-store/);
    return { ...(await r.json()), cookie: r.headers.get("set-cookie") };
  };
  const list = { action: "public" },
    admin = { action: "admin" },
    submit = { action: "submit", message: "Hello" },
    login = { action: "login", password: db.password };
  await post(list, 403, { origin: "http://192.168.1.2:4174" });
  await post(admin, 401);
  await post(submit, 403, { origin: "https://other.example" });
  await post(submit, 403, { "x-mmyz-tree": "" });
  await post(submit, 503, { "x-vercel-forwarded-for": "" });
  await post({ ...submit, message: "x".repeat(5000) }, 413);
  for (const item of [
    { name: "x".repeat(49) },
    { message: "a".repeat(501) },
    { message: "  " },
    { website: "bot" },
    { message: 2 },
    { status: "approved" },
    { name: "a\nb" },
  ])
    await post({ ...submit, ...item }, 400);
  const hash = process.env.ADMIN_PASSWORD_HASH;
  delete process.env.ADMIN_PASSWORD_HASH;
  await post(login, 503);
  process.env.ADMIN_PASSWORD_HASH = hash;
  db.offline = true;
  await post(submit, 502);
  db.offline = false;
  for (let i = 0; i < 5; i++)
    await post({ ...login, password: "invalid" }, 401);
  await post(login, 429);
  db.now += 901;
  const { cookie } = await post(login);
  for (const flag of [
    "__Host-",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Max-Age=1800",
  ])
    assert.ok(cookie.includes(flag));
  const auth = { cookie: cookie.split(";")[0] };
  assert.equal((await post(submit, 201)).saved, true);
  await post({ ...submit, message: " HELLO  " }, 429);
  const attack = "<img src=x onerror=alert(1)>";
  await post({ ...submit, name: "Taylor", message: attack }, 201);
  await post({ ...submit, message: "four" }, 201);
  await post({ ...submit, message: "five" }, 429);
  assert.deepEqual((await post(list)).messages, []);
  await post({ ...list, filter: "pending" }, 400);
  const page = await post(admin, 200, auth);
  assert.equal(page.pending, 3);
  assert.equal(page.total, 3);
  const { id } = page.messages.find((m) => m.name === "Taylor");
  const approve = { action: "approved", id };
  await post(approve, 401);
  await post(approve, 403, auth);
  auth["x-tree-csrf"] = page.csrf;
  await post(approve, 200, auth);
  assert.deepEqual(
    (await post(list)).messages.map((m) => m.message),
    [attack],
  );
  await post({ action: "hidden", id }, 200, auth);
  assert.deepEqual((await post(list)).messages, []);
  assert.equal(
    (await post({ ...admin, filter: "hidden" }, 200, auth)).messages.length,
    1,
  );
  await post({ action: "pending", id }, 200, auth);
  await post({ action: "pending", id }, 409, auth);
  await post(approve, 200, auth);
  await post({ action: "delete", id }, 400, auth);
  await post({ action: "delete", id, confirm: id }, 200, auth);
  assert.deepEqual((await post(list)).messages, []);
  await post(approve, 404, auth);
  for (let i = 0; i < 8; i++)
    await post({ ...submit, message: "note " + i }, 201, {
      "x-vercel-forwarded-for": "192.0.2." + (2 + i),
    });
  for (const n of [1, 2]) {
    const batch = await post({ ...admin, page: n }, 200, auth);
    assert.equal(batch.pages, 2);
    for (const note of batch.messages)
      await post({ ...approve, id: note.id }, 200, auth);
  }
  assert.equal((await post(list)).messages.length, 6);
  assert.equal((await post({ ...list, page: 2 })).messages.length, 4);
  assert.ok(![...db.store.keys()].join().includes(ip));
  await post({ action: "logout" }, 200, auth);
  await post(admin, 401, auth);
  const again = await post(login);
  db.now += 86400;
  await post(admin, 401, { cookie: again.cookie });
  assert.equal((await post(list)).messages[0].name, "Anonymous");
  // Exercise the global limit independently of the client limit.
  for (let i = 0; i < 41; i++) {
    await post({ ...submit, message: "hour " + i }, i === 40 ? 429 : 201, {
      "x-vercel-forwarded-for": "192.0.2." + (i + 10),
    });
  }
  db.now += 3601;
  const pending = db.store.get("mmyz:{tree}:pending");
  for (let i = 0; i < 500; i++) pending.set("fixture" + i, i);
  await post(submit, 507);
  pending.clear();
  const all = db.store.get("mmyz:{tree}:all");
  for (let i = 0; i < 5000; i++) all.set("fixture" + i, i);
  await post(submit, 507);
});
