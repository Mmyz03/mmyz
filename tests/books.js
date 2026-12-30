import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("checks", { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4198, strictPort: true },
});
const browser = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: ["--hide-scrollbars"],
});
try {
  for (const [device, width, height] of [
    ["desktop", 1366, 768],
    ["mobile", 390, 844],
    ["tablet", 768, 1024],
    ["small", 320, 568],
  ]) {
    const mobile = width <= 720;
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/api/whisper", (r) =>
      r.fulfill({ json: { messages: [], page: 1, pages: 1 } }),
    );
    await p.goto("http://127.0.0.1:4198/");
    await p
      .locator("#experience")
      .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    if (height > 700) await p.locator(".board").waitFor();
    await p.waitForTimeout(600);
    const shot = (name) =>
      p.screenshot({ path: "checks/task26-" + device + "-" + name + ".png" });
    await shot("shelf");
    if (device === "desktop" || device === "mobile")
      await p.emulateMedia({ reducedMotion: "no-preference" });
    const reader = p.locator(".reader[open]:not(.moving)");
    const sizes = () =>
      p.evaluate(() =>
        ["body", "nav", "#experience", ".canopy canvas"].map(
          (s) => document.querySelector(s).getBoundingClientRect().width,
        ),
      );
    const before = await sizes();
    for (const [i, button] of (await p.locator(".volume").all()).entries()) {
      await button.evaluate((el) =>
        el.scrollIntoView({ behavior: "instant", block: "nearest" }),
      );
      const y = await p.evaluate(() => scrollY);
      if (mobile) await button.tap();
      else {
        await button.focus();
        await p.keyboard.press("Enter");
      }
      await reader.waitFor();
      assert.ok(
        await reader.evaluate((d) => d.contains(document.activeElement)),
      );
      assert.deepEqual(await sizes(), before);
      if (!i) {
        await p.waitForTimeout(250);
        await shot("open");
      }
      if (!mobile)
        assert.equal(
          await reader.locator(".frontispiece").innerText(),
          await button.innerText(),
        );
      const surface = reader.locator(".current");
      if (mobile)
        await reader.evaluate((el) => {
          el.dataset.turns = "";
          el.onanimationstart = (e) => {
            if (e.animationName !== "mobileTurn") return;
            const origin = parseFloat(
              getComputedStyle(e.target).transformOrigin,
            );
            el.dataset.turns +=
              origin === 0
                ? "L"
                : Math.abs(origin - e.target.offsetWidth) < 1
                  ? "R"
                  : "?";
          };
        });
      async function pressPage(right) {
        const box = await surface.boundingBox();
        const position = {
          x: box.width * (right ? 0.75 : 0.25),
          y: box.height * 0.4,
        };
        if (mobile) await surface.tap({ position });
        else await surface.click({ position });
        await p.locator(".turning").waitFor({ state: "detached" });
        assert.equal(
          await reader.locator(".pagination span").innerText(),
          right ? "2" : "1",
        );
      }
      if (device === "desktop") {
        const right = reader.locator(".current .leaf").last();
        await right.hover();
        await p.waitForTimeout(380);
        assert.equal(
          await right.evaluate(
            (el) => getComputedStyle(el, "::after").transform,
          ),
          "matrix(1, 0, 0, 1, 0, 0)",
        );
        if (!i) await shot("curl");
      }
      await pressPage(true);
      await pressPage(false);
      if (mobile)
        assert.equal(
          await reader.getAttribute("data-turns"),
          device === "small" ? "" : "LR",
        );
      async function swipe(forward) {
        const session = await p.context().newCDPSession(p);
        for (const [type, x] of [
          ["touchStart", forward ? 250 : 90],
          ["touchMove", forward ? 90 : 250],
          ["touchEnd", 0],
        ]) {
          await session.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: x ? [{ x, y: 300 }] : [],
          });
        }
        await session.detach();
        await p.locator(".turning").waitFor({ state: "detached" });
      }
      let count = 0;
      for (let turns = 0; turns < 4; turns++) {
        assert.equal(
          await reader.locator(".pagination span").innerText(),
          String(turns + 1),
        );
        count += await reader.locator(".spread .entry").count();
        assert.ok(
          await reader
            .locator(".spread .leaf")
            .evaluateAll((els) =>
              els.every((e) => e.scrollWidth <= e.clientWidth + 1),
            ),
        );
        const next = reader.getByLabel("Next page");
        if ((await next.getAttribute("aria-disabled")) === "true") {
          const box = await surface.boundingBox();
          await surface.click({ position: { x: box.width * 0.75, y: 80 } });
          assert.equal(
            await reader.locator(".pagination span").innerText(),
            String(turns + 1),
          );
          break;
        }
        if (!i && mobile) await swipe(true);
        else if (mobile) await next.tap();
        else await p.keyboard.press("ArrowRight");
        await p.locator(".turning").waitFor({ state: "detached" });
        if (!i) await shot("entries");
      }
      assert.equal(count, i === 3 ? 2 : 3);
      if (count === 3) {
        if (!i && mobile) await swipe(false);
        else await reader.getByLabel("Previous page").click();
        await p.locator(".turning").waitFor({ state: "detached" });
      }
      if (device === "mobile")
        assert.equal(
          await reader.getAttribute("data-turns"),
          count === 3 ? "LRLLR" : "LRL",
        );
      if (i === 0) {
        if (mobile) await swipe(false);
        const position = { x: 30, y: 80 };
        if (mobile) await surface.tap({ position });
        else await surface.click({ position });
      } else if (i === 1 && mobile) {
        await swipe(false);
        await swipe(false);
      } else if (i === 2 && !mobile)
        await reader.getByLabel("Return to shelf").click();
      else if (mobile) await reader.getByLabel("Close book").tap();
      else await p.keyboard.press("Escape");
      await p.locator(".reader[open]").waitFor({ state: "hidden" });
      assert.equal(await p.evaluate(() => scrollY), y);
      assert.ok(await button.evaluate((e) => e === document.activeElement));
      assert.deepEqual(await sizes(), before);
    }
    assert.deepEqual(errors, []);
    console.log(device, before);
    await p.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
