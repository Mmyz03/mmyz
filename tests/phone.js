import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

mkdirSync("checks", { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4195, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const secure of [false, true]) {
    const width = secure ? 390 : 320;
    const p = await browser.newPage({
      viewport: { width, height: 740 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    let requests = 0;
    p.on("pageerror", (e) => errors.push(e.message));
    // Simulate HTTP LAN and HTTPS origins using only local files and isolated test data.
    await p.route("**/*", async (r) => {
      const path = new URL(r.request().url()).pathname;
      if (path === "/api/whisper") {
        requests++;
        return r.fulfill({
          status: secure ? 200 : 403,
          json: { messages: [], page: 1, pages: 1 },
        });
      }
      return r.fulfill({
        response: await p.request.get("http://127.0.0.1:4195" + path),
      });
    });
    await p.addInitScript(() => {
      if (window.isSecureContext)
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: async (value) => {
              window.modern = value;
            },
          },
        });
      document.execCommand = (cmd) => {
        if (cmd !== "copy") return false;
        window.legacy = getSelection().toString();
        return true;
      };
    });
    await p.goto((secure ? "https" : "http") + "://portfolio.test/");
    assert.equal(await p.evaluate(() => isSecureContext), secure);
    const photo = p.locator(".portrait img");
    const start = await photo.boundingBox();
    async function center(selector) {
      await p
        .locator(selector)
        .first()
        .evaluate((e) =>
          e.scrollIntoView({ block: "center", behavior: "instant" }),
        );
    }
    await center("#tree");
    await p.locator(".grove").waitFor();
    if (!secure) {
      await p.getByText(/Live notes require/).waitFor();
      await p.locator(".grove textarea").fill("Local check");
      await p.getByText("Send Whisper", { exact: true }).tap();
      await p.getByText(/localhost to send/).waitFor();
      assert.equal(requests, 0);
    }
    await center(".journeyCard");
    await p.locator(".journeyCard").tap();
    await p.locator(".gameChoice").first().tap();
    const id = await p.locator(".gamingProfile dd span").innerText();
    await p.locator(".gamingProfile button").tap();
    await p.getByText("Copied!", { exact: true }).waitFor();
    assert.equal(await p.evaluate(() => window.modern || window.legacy), id);
    assert.equal(await p.evaluate(() => Boolean(window.modern)), secure);
    await p.keyboard.press("Escape");
    await p.locator(".detail").waitFor({ state: "hidden" });
    await p.keyboard.press("Escape");
    await p.locator(".journeyDialog").waitFor({ state: "hidden" });
    await center(".ticTacToe .tools");
    const mode = p.locator(".ticTacToe select"),
      restart = p.locator(".ticTacToe .tools button");
    assert.equal(
      (await mode.boundingBox()).height,
      (await restart.boundingBox()).height,
    );
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await mode.tap();
    await p.waitForTimeout(300);
    await p.screenshot({ path: "checks/task33-mode-" + width + ".png" });
    await p.keyboard.press("Escape");
    await restart.tap();
    await p.locator(".spinning").waitFor();
    assert.ok(
      await restart
        .locator(".spinning")
        .evaluate((el) =>
          el.getAnimations().some((a) => a.animationName === "spinRestart"),
        ),
    );
    await center(".toolsToggle");
    const toggle = p.locator(".toolsToggle");
    await p.waitForTimeout(350);
    const top = await p.evaluate(() => scrollY);
    await toggle.evaluate((el) => {
      const pointer = (type, x) =>
        el.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerType: "touch",
            isPrimary: true,
            clientX: x,
          }),
        );
      pointer("pointerdown", 10);
      const pressed = el
        .getAnimations()
        .some((a) => a.effect.getKeyframes().some((k) => k.scale));
      pointer("pointermove", 36);
      if (
        !pressed ||
        el
          .getAnimations()
          .some((a) => a.effect.getKeyframes().some((k) => k.scale))
      )
        throw Error("Press cancellation");
    });
    // Use the same screen coordinates twice. Locator taps auto-scroll moving controls.
    const box = await toggle.boundingBox();
    const tap = () =>
      p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await tap();
    const list = p.locator("#toolList");
    assert.ok(
      await list.evaluate((el) =>
        el
          .getAnimations()
          .some((a) =>
            a.effect.getKeyframes().some((k) => k.clipPath && !k.height),
          ),
      ),
    );
    await p.waitForTimeout(150);
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    await tap();
    await p.waitForTimeout(480);
    assert.equal((await p.locator("#toolList").boundingBox()).height, 0);
    assert.ok(
      Math.abs(top - (await p.evaluate(() => scrollY))) <= 2,
      "Tools toggle changed scroll position",
    );
    await center("footer");
    const before = await p.evaluate(() => scrollY);
    await p.locator(".farewell").tap();
    await p.waitForTimeout(400);
    assert.equal(await p.evaluate(() => scrollY), before);
    assert.equal((await photo.boundingBox()).width, start.width);
    assert.ok(
      await p.evaluate(() =>
        [...document.querySelectorAll("button,a,select,h2,.farewell")].every(
          (el) =>
            getComputedStyle(el).webkitTapHighlightColor === "rgba(0, 0, 0, 0)",
        ),
      ),
    );
    assert.deepEqual(errors, []);
    console.log(width, secure ? "HTTPS" : "LAN", "passed");
    await p.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
