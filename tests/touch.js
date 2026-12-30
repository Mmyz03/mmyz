import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("checks", { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4187, strictPort: true },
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
    await p.goto("http://127.0.0.1:4187/");
    await p
      .locator("#play")
      .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    p.setDefaultTimeout(7000);
    await p.locator(".journeyCard img").evaluate((img) => img.decode());
    const game = p.locator(".ticTacToe");
    const card = p.locator(".journeyCard");
    assert.ok(
      await card.locator(".journeyCopy").evaluate((el) => {
        const style = getComputedStyle(el);
        return (
          style.textAlign === "center" &&
          style.paddingLeft === style.paddingRight &&
          getComputedStyle(el.firstElementChild).textAlign === "center"
        );
      }),
    );
    const board = await game.boundingBox(),
      setup = await card.boundingBox();
    const gap = mobile
      ? setup.y - board.y - board.height
      : setup.x - board.x - board.width;
    console.log(width, gap);
    assert.ok(mobile ? gap >= 55 : gap >= 59 && gap <= 81);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (device === "compact") {
      for (const w of [360, 375, 390, 401, 414, 430, 480, 640, 760, 320]) {
        await p.setViewportSize({ width: w, height });
        const issues = await p.locator(".games").evaluate((grid) => {
          const center = document.documentElement.clientWidth / 2;
          const box = (selector) =>
            grid.querySelector(selector).getBoundingClientRect();
          const failures = [];
          for (const selector of [
            ".ticTacToe",
            "h3",
            ".tools",
            ".board",
            '[role="status"]',
            ".actions",
            ".journeyCard",
          ]) {
            const rect = box(selector);
            if (
              Math.abs(rect.left + rect.width / 2 - center) > 0.5 ||
              rect.left < 0
            )
              failures.push(selector);
          }
          for (const [first, last] of [
            ["select", ".tools button"],
            [".actions a:first-child", ".actions a:last-child"],
          ]) {
            const a = box(first),
              b = box(last);
            if (
              Math.abs(a.top - b.top) > 1 ||
              a.right >= b.left ||
              Math.abs(a.left + b.right - 2 * center) > 1
            )
              failures.push(first);
          }
          if (
            grid.scrollWidth > grid.clientWidth ||
            box(".journeyCard").top - box(".ticTacToe").bottom < 55
          )
            failures.push("spacing");
          return failures;
        });
        assert.deepEqual(
          issues,
          [],
          "mobile game alignment at " + w + "px: " + issues,
        );
      }
    }
    await game.locator("select").selectOption("pvp");
    for (const n of [0, 4, 2, 1])
      await game.locator(".board button").nth(n).click();
    await p.setViewportSize({
      width,
      height: Math.ceil((await p.locator("#play").boundingBox()).height),
    });
    await p
      .locator("#play")
      .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    await p.screenshot({
      path: "checks/task29-" + device + ".png",
      animations: "disabled",
    });
    await p.setViewportSize({ width, height });
    if (device === "desktop") {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      for (const id of [
        "about",
        "projects",
        "research",
        "skills",
        "experience",
        "play",
        "tree",
        "contact",
      ]) {
        const heading = p.locator("#" + id + " h2").first();
        await heading.evaluate((el) =>
          el.scrollIntoView({ behavior: "instant", block: "center" }),
        );
        await heading.hover();
        assert.equal(await heading.evaluate((el) => el.style.translate), "");
        await p.mouse.down();
        await p.waitForFunction(
          (el) => Number(getComputedStyle(el).scale) < 1,
          await heading.elementHandle(),
        );
        await p.mouse.up();
        await p.waitForFunction(
          (el) => getComputedStyle(el).scale === "none",
          await heading.elementHandle(),
        );
        assert.equal(await p.locator("dialog[open]").count(), 0);
      }
      for (const control of await p
        .locator(
          ".workList button, #research .pill, .network button, .journeyCard, #contact a",
        )
        .all()) {
        await control.evaluate((el) =>
          el.scrollIntoView({ behavior: "instant", block: "center" }),
        );
        await control.hover({ position: { x: 12, y: 12 } });
        assert.ok(
          await control.evaluate((el) => parseFloat(el.style.translate) < 0),
          await control.textContent(),
        );
        await p.mouse.move(0, 0);
        assert.equal(await control.evaluate((el) => el.style.translate), "");
      }
    }
    if (device === "mobile") {
      const menu = p.locator(".menuBtn"),
        close = p.locator(".menuClose");
      await menu.tap();
      assert.equal(await p.locator(".touchFill").count(), 0);
      await close.tap();
      await close.waitFor({ state: "hidden" });
      await p.emulateMedia({ reducedMotion: "no-preference" });
      for (const id of [
        "about",
        "projects",
        "research",
        "skills",
        "experience",
        "play",
        "tree",
        "contact",
      ]) {
        const h = p.locator("#" + id + " h2").first();
        await h.evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
        await h.tap();
        assert.ok(
          await h.evaluate((el) =>
            el
              .getAnimations()
              .some((a) => a.effect.getKeyframes().some((f) => f.scale)),
          ),
          id,
        );
        assert.equal(await p.locator("dialog[open]").count(), 0);
        await p.waitForFunction(
          (heading) =>
            !heading
              .getAnimations()
              .filter((a) => a.playState === "running")
              .some((a) => a.effect.getKeyframes().some((f) => f.scale)),
          await h.elementHandle(),
          { timeout: 1200 },
        );
        if (id === "skills" || id === "tree") {
          const states = await p.evaluate(() =>
            [".orbit svg", ".wheel span", ".branches"].map((selector) => {
              const el = document.querySelector(selector);
              return (
                el && getComputedStyle(el).animationPlayState.split(",")[0]
              );
            }),
          );
          const toolsState = id === "skills" ? "running" : "paused";
          assert.deepEqual(states.slice(0, 2), [toolsState, toolsState]);
          if (id === "tree") assert.equal(states[2], "running");
          else if (states[2]) assert.equal(states[2], "paused");
        }
        assert.equal(
          await h.evaluate((el) => getComputedStyle(el).scale),
          "none",
        );
      }
      const session = await p.context().newCDPSession(p);
      await p
        .locator("#play h2")
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      const before = await p.evaluate(() => scrollY);
      for (const y of [422, 400, 365, 320, 275]) {
        await session.send("Input.dispatchTouchEvent", {
          type: y === 422 ? "touchStart" : "touchMove",
          touchPoints: [{ x: 110, y }],
        });
      }
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await p.waitForFunction((y) => scrollY > y + 30, before);
      // A tap during inertial scrolling stops the fling without firing click.
      await p.evaluate(
        () =>
          new Promise((resolve) => {
            let timer;
            function settled() {
              window.removeEventListener("scroll", reset);
              resolve();
            }
            function reset() {
              clearTimeout(timer);
              timer = setTimeout(settled, 180);
            }
            window.addEventListener("scroll", reset);
            reset();
          }),
      );
      assert.equal(
        await p
          .locator("#play h2")
          .evaluate((el) => getComputedStyle(el).scale),
        "none",
      );
      await p.evaluate(() => {
        document.addEventListener("animationstart", (e) => {
          if (e.animationName === "tapBlue")
            document.body.dataset.pulses = String(
              Number(document.body.dataset.pulses || 0) + 1,
            );
        });
      });
      for (const button of [menu, close, p.locator(".backTop")]) {
        await button.tap();
        const pulse = p.locator(".touchFill");
        await pulse.waitFor({ state: "attached", timeout: 1000 });
        assert.equal(await pulse.count(), 1);
        assert.equal(
          await pulse
            .locator(".magneticDisc")
            .evaluate((el) => getComputedStyle(el, "::before").backgroundColor),
          "rgb(69, 92, 233)",
        );
        await pulse.waitFor({ state: "detached" });
        if (button === close) await close.waitFor({ state: "hidden" });
      }
      await p.locator(".sectionCurtain").waitFor({ state: "hidden" });
      assert.ok(await p.evaluate(() => scrollY < 2));
      assert.equal(await p.locator("body").getAttribute("data-pulses"), "3");
      await menu.focus();
      await p.keyboard.press("Tab");
      await p.keyboard.press("Shift+Tab");
      assert.equal(
        await menu.evaluate(
          (el) =>
            el.matches(":focus-visible") &&
            getComputedStyle(el).outlineStyle === "solid",
        ),
        true,
      );
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
  server.httpServer.close();
}
