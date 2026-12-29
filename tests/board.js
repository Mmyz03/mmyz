import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("checks", { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4199, strictPort: true },
});
const b = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: ["--hide-scrollbars"],
});
try {
  for (const [device, width, height] of [
    ["desktop", 1366, 768],
    ["mobile", 390, 844],
    ["compact", 320, 568],
  ]) {
    const mobile = device !== "desktop";
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/api/whisper", (r) =>
      r.fulfill({ json: { messages: [], page: 1, pages: 1 } }),
    );
    await p.goto("http://127.0.0.1:4199/");
    await p
      .locator("#play")
      .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    const game = p.locator(".ticTacToe"),
      cells = game.locator(".board button"),
      mode = game.locator("select"),
      status = game.getByRole("status");
    await game.waitFor();
    await mode.selectOption("pvp");
    await game.evaluate((el) =>
      window.scrollTo({
        top:
          el.getBoundingClientRect().top +
          scrollY -
          (innerWidth <= 720 ? 106 : 122),
        behavior: "instant",
      }),
    );
    const size = () =>
      game
        .locator(".board")
        .evaluate((el) => [el.offsetWidth, el.offsetHeight, el.offsetTop]);
    const before = await size();
    assert.equal(before[0], before[1]);
    assert.ok((await game.boundingBox()).x > 12);
    if (device !== "compact")
      await p.emulateMedia({ reducedMotion: "no-preference" });
    const play = async (...moves) => {
      for (const i of moves)
        if (mobile) await cells.nth(i).tap();
        else await cells.nth(i).click();
    };
    const shot = (name) =>
      p.screenshot({ path: "checks/task27-" + device + "-" + name + ".png" });
    const restart = game.getByText("Restart");
    await play(0, 1, 4, 2);
    await p.mouse.move(1, 1);
    await p.waitForTimeout(540);
    await shot("play");
    if (!mobile) {
      await cells.nth(8).hover();
      await p.waitForTimeout(300);
      assert.ok(
        await cells
          .nth(8)
          .locator(".preview")
          .evaluate((el) => Number(getComputedStyle(el).opacity) > 0),
      );
    }
    await play(8);
    await p.waitForTimeout(1500);
    assert.equal(await status.innerText(), "X wins");
    assert.equal(await game.locator(".win").count(), 3);
    assert.equal(await game.locator(".winRule").count(), 1);
    await shot("win");
    if (device === "compact")
      assert.equal(
        await game.evaluate((el) => el.getAnimations({ subtree: true }).length),
        0,
      );
    assert.deepEqual(await size(), before);
    await restart.click();
    await game.locator(".clearing").waitFor({ state: "detached" });
    assert.equal(await game.locator(".played").count(), 0);
    await play(0, 1, 2, 4, 3, 7);
    assert.equal(await status.innerText(), "O wins");
    await restart.click();
    await play(0, 1, 2, 4, 3, 5, 7, 6, 8);
    assert.equal(await status.innerText(), "Draw");
    assert.equal(await game.locator(".winRule").count(), 0);
    await mode.selectOption("bihar");
    await cells.first().evaluate((el) => el.click());
    await mode.selectOption("pvp");
    await p.waitForTimeout(500);
    assert.equal(await game.locator(".played").count(), 0);
    await mode.selectOption("bihar");
    for (const [human, response] of [
      [0, 4],
      [1, 2],
      [3, 6],
    ]) {
      await play(human);
      await cells.nth(response).locator(".played .pieceO").waitFor();
    }
    assert.equal(await status.innerText(), "AI wins");
    assert.equal(await game.locator(".win .pieceO").count(), 3);
    await mode.selectOption("easy");
    await play(0);
    await game.locator(".played .pieceO").waitFor();
    assert.equal(await status.innerText(), "X to play");
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(await size(), before);
    assert.deepEqual(errors, []);
    console.log(device, before, "passed");
    await p.close();
  }
} finally {
  await b.close();
  server.httpServer.close();
}
