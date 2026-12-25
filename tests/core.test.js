import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/whisper.js";
import { makeMove, createGameState } from "../src/game.js";
import { getBestMove } from "../src/ai.js";
test("game wins, illegal moves, draw and minimax block", () => {
  const g = createGameState("pvp");
  for (const i of [0, 3, 1, 4, 2]) makeMove(g, i);
  assert.equal(g.winner, "X");
  assert.equal(makeMove(g, 5).success, false);
  const d = createGameState("pvp");
  for (const i of [0, 1, 2, 4, 3, 5, 7, 6, 8]) makeMove(d, i);
  assert.equal(d.gameStatus, "draw");
  assert.equal(
    getBestMove(["X", "X", null, null, "O", null, null, null, null]),
    2,
  );
});
test("fixed recipient, validation, limits and provider failures (mock fetch)", async (t) => {
  const origin = "https://mmyz.vercel.app",
    to = "mohammadmayiz9060@gmail.com";
  const headers = {
    origin,
    "content-type": "application/json",
    "x-vercel-forwarded-for": "192.0.2.1",
  };
  async function submit(body, extra = {}) {
    let code;
    await handler(
      { method: "POST", headers, body, ...extra },
      {
        writeHead(n) {
          code = n;
        },
        end(data) {
          assert.equal(JSON.parse(data).accepted, code === 200);
        },
      },
    );
    return code;
  }
  Object.assign(process.env, {
    SITE_URL: origin,
    RESEND_API_KEY: "",
    WHISPER_FROM_EMAIL: "sender@example.org",
    WHISPER_RECIPIENT_EMAIL: to,
    UPSTASH_REDIS_REST_URL: "https://mock.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "fake",
    RATE_SECRET: "a".repeat(32),
  });
  let allowed = 1,
    fail = false;
  const note = { message: "Hello, tree!" };
  let emails = 0;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const input = JSON.parse(opts.body);
    if (url === "https://mock.upstash.io") {
      assert.equal(input[0], "EVAL");
      assert.ok(!opts.body.includes("192.0.2.1"));
      assert.ok(!opts.body.includes(note.message));
      return Response.json({ result: allowed });
    }
    emails++;
    assert.deepEqual(input.to, [to]);
    assert.ok(!input.text.includes("192.0.2.1"));
    assert.ok(input.text.includes(note.message));
    return Response.json(fail ? {} : { id: "mock" });
  });
  assert.equal(await submit(note), 503);
  process.env.RESEND_API_KEY = "mock";
  for (const body of [
    { message: " " },
    { message: "a".repeat(501) },
    { ...note, to: "other" },
    { ...note, website: "bot" },
    { message: 4 },
  ])
    assert.equal(await submit(body), 400);
  assert.equal(await submit(note, { method: "GET" }), 405);
  assert.equal(
    await submit(note, {
      headers: { ...headers, origin: "https://mock.upstash.io" },
    }),
    403,
  );
  assert.equal(
    await submit(note, { headers: { ...headers, "content-length": "4097" } }),
    413,
  );
  assert.equal(await submit(note), 200);
  allowed = 0;
  assert.equal(await submit(note), 429);
  assert.equal(emails, 1);
  allowed = 1;
  fail = true;
  assert.equal(await submit(note), 502);
});
