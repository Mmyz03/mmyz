import { chromium } from "playwright";
import { preview } from "vite";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
mkdirSync("checks", { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4178, strictPort: true },
});
const url = "http://127.0.0.1:4178/";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("503"))
      errors.push(m.text());
  });
  await p.addInitScript(() => {
    window.stats = { cls: 0, lcp: 0 };
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => {
        if (!e.hadRecentInput) window.stats.cls += e.value;
      }),
    ).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => (window.stats.lcp = e.startTime)),
    ).observe({ type: "largest-contentful-paint", buffered: true });
  });

  async function checkHero(page) {
    assert.deepEqual(
      await page.evaluate(() => {
        const hero = document.querySelector("header#top");
        const img = hero.querySelector(".portrait img");
        const about = document.querySelector("#about");
        return [
          scrollY,
          document.querySelectorAll("header").length,
          document.querySelectorAll("#particles").length,
          hero.querySelectorAll("canvas").length,
          Math.round(hero.getBoundingClientRect().height - innerHeight),
          Math.round(about.getBoundingClientRect().top - innerHeight),
          img.complete &&
            img.naturalWidth > 0 &&
            getComputedStyle(img).maskImage !== "none",
          document.documentElement.scrollWidth - innerWidth,
        ];
      }),
      [0, 1, 0, 1, 0, 0, true, 0],
    );
  }
  function trackField() {
    const proto = WebGLRenderingContext.prototype;
    const original = proto.uniform3f;
    const draw = proto.drawArrays;
    window.framesDrawn = 0;
    proto.drawArrays = function (...args) {
      window.framesDrawn++;
      return draw.apply(this, args);
    };
    proto.uniform3f = function (location, x, y, power) {
      window.power = power;
      return original.call(this, location, x, y, power);
    };
  }
  await p.addInitScript(trackField);
  await p.goto(url);
  await p.locator(".intro").waitFor();
  await p.waitForFunction(() =>
    document
      .querySelector(".intro")
      ?.getAnimations()
      .some((a) => a.currentTime > 370),
  );

  await p.screenshot({ path: "checks/entrance.png" });
  await p.locator(".intro").waitFor({ state: "detached" });
  await checkHero(p);
  await p.waitForTimeout(5200);
  await checkHero(p);
  assert.ok(await p.evaluate(() => window.framesDrawn > 1));
  assert.equal(await p.locator("nav .logo").textContent(), "Hey there! 👋");
  assert.equal(
    await p.locator(".title p").first().textContent(),
    "I am Mohammed Mayiz Mohtesham",
  );
  assert.equal(
    await p.locator("h1").textContent(),
    "Data Scientist & Engineer.",
  );
  await p.mouse.move(510, 705);
  await p.waitForFunction(() => window.power > 0);
  await p.waitForTimeout(300);
  await p.screenshot({ path: "checks/desktop.png" });
  console.log("performance", await p.evaluate(() => window.stats));
  assert.ok(
    await p.evaluate(() =>
      document.querySelector("canvas").getContext("webgl")?.getParameter(35725),
    ),
  );
  const touch = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await touch.addInitScript(trackField);
  touch.on("pageerror", (e) => errors.push(e.message));
  await touch.route(/intro(-small)?\.webp$/, async (r) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await r.continue();
  });
  await touch.goto(url, { waitUntil: "domcontentloaded" });
  await touch.waitForTimeout(2120);
  assert.equal(
    await touch
      .locator(".intro")
      .evaluate((el) => el.getBoundingClientRect().top),
    0,
  );
  await touch.locator(".intro").waitFor({ state: "detached" });
  await checkHero(touch);
  await touch.screenshot({ path: "checks/hero-mobile.png" });
  await touch.touchscreen.tap(24, 224);
  await touch.waitForFunction(() => window.power > 0);
  await touch.locator("nav .logo").tap();
  await touch.waitForFunction(() => scrollY === 0);
  await checkHero(touch);
  await replayFromCurrentPosition(touch);
  await touch.close();
  await p.mouse.wheel(0, 470);
  await p.waitForFunction(() => scrollY > 400);
  await p.waitForTimeout(850);
  await p.screenshot({ path: "checks/hero-about.png" });
  await p.locator(".scrollCue").click();
  await p.waitForFunction(
    () =>
      Math.abs(document.querySelector("#about").getBoundingClientRect().top) <
      1,
  );
  await p.waitForTimeout(250);
  const paused = await p.evaluate(() => window.framesDrawn);
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => window.framesDrawn), paused);
  await p.mouse.wheel(0, -1100);
  await p.waitForFunction(() => scrollY === 0);
  await checkHero(p);
  await p.locator("#about .magnet").hover();
  assert.notEqual(
    await p.locator("#about .magnet").evaluate((e) => e.style.translate),
    "",
  );
  assert.notEqual(
    await p.locator(".progress").evaluate((e) => e.style.transform),
    "scaleX(0)",
  );
  assert.equal(await p.locator(".intro").count(), 0);
  assert.equal(
    await p
      .locator("#about .bio")
      .innerText()
      .then((t) => t.replace(/\s+/g, " ")),
    "I’m Mayiz, a computer science undergraduate specializing in data science, based in Bhatkal, Karnataka, India.",
  );
  await p.locator("#about").scrollIntoViewIfNeeded();
  await p.screenshot({ path: "checks/task03-about.png" });

  async function replayFromCurrentPosition(page) {
    await page.reload();
    await page.locator(".intro[open]").waitFor();
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert.equal(new URL(page.url()).hash, "");
    await page.waitForFunction(() =>
      document
        .querySelector(".intro")
        ?.getAnimations()
        .some((a) => a.currentTime > 0),
    );
    await page.locator(".intro").waitFor({ state: "detached" });
    await checkHero(page);
  }
  // Retain the hash from the scroll cue and the same tab across reloads.
  assert.equal(new URL(p.url()).hash, "#about");
  assert.ok(await p.evaluate(() => scrollY > 0));
  await replayFromCurrentPosition(p);
  await replayFromCurrentPosition(p);
  await p.evaluate(() =>
    scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  assert.ok(await p.evaluate(() => scrollY > innerHeight));
  await replayFromCurrentPosition(p);
  await p.reload();
  await p.getByText("Skip intro").click();
  await p.locator(".intro").waitFor({ state: "detached" });
  await checkHero(p);
  await p.reload();
  await p.locator(".intro").waitFor();
  await p.keyboard.press("Escape");
  await p.locator(".intro").waitFor({ state: "detached" });
  await checkHero(p);

  await p.locator(".menuBtn").click();
  await p.keyboard.press("Escape");
  await p.locator(".menu").waitFor({ state: "hidden" });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.locator(".menuBtn").click();
  await p.locator('.menu a[href="#play"]').click();
  await p.locator(".board").waitFor();
  await p.locator("#tree").scrollIntoViewIfNeeded();
  await p.locator("textarea").waitFor();
  await p.evaluate(async () => {
    await Promise.all(
      [...document.images].map((i) => {
        i.loading = "eager";
        return i.decode();
      }),
    );
  });
  console.log("loaded");
  for (const [w, h] of [
    [320, 568],
    [360, 740],
    [375, 667],
    [390, 844],
    [414, 896],
    [430, 932],
    [768, 1024],
    [820, 1180],
    [844, 390],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(180);
    await checkHero(p);
    const screen = {
      320: "compact",
      820: "tablet",
      844: "landscape",
      1366: "laptop",
      1440: "desktop",
      2560: "wide",
    }[w];
    if (screen) await p.screenshot({ path: "checks/hero-" + screen + ".png" });
    const overflow = await p.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    assert.equal(overflow, 0, "width " + w);
    if (overflow)
      console.log(
        "overflow",
        w,
        overflow,
        await p.evaluate(() =>
          [...document.querySelectorAll("*")]
            .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
            .slice(0, 4)
            .map((el) => el.tagName + el.className),
        ),
      );
    if (w === 390 || w === 1440) {
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(400);
      await p.screenshot({ path: "checks/full-" + w + ".png", fullPage: true });
      if (w === 390) await p.screenshot({ path: "checks/mobile.png" });
    }
  }
  await p.setViewportSize({ width: 1280, height: 800 });
  const violations = (
    await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations.map((v) => v.id);
  console.log("axe", violations);
  assert.deepEqual(violations, []);
  assert.equal(await p.locator("article .actions a,.row a").count(), 11);
  for (const href of await p
    .locator('a[href^="#"]')
    .evaluateAll((list) => list.map((a) => a.hash)))
    assert.equal(await p.locator(href).count(), 1);
  for (const label of ["Download Paper", "Download Résumé"]) {
    const download = p.waitForEvent("download");
    await p.getByText(label).first().click();
    assert.ok((await download).suggestedFilename().endsWith(".pdf"));
  }
  for (const el of await p.locator(".network button").all()) {
    await el.click();
    assert.equal(await el.getAttribute("aria-pressed"), "true");
  }
  const sq = p.locator(".board button");
  for (const mode of ["easy", "medium", "bihar", "pvp"]) {
    await p.locator("select").selectOption(mode);
    await sq.first().click();
    if (mode === "pvp") {
      for (const n of [3, 1, 4, 2]) await sq.nth(n).click();
      await p.getByText("X wins").waitFor();
    } else await p.locator(".board button", { hasText: "O" }).waitFor();
    await p.getByText("Restart").click();
    assert.equal(await p.locator(".board button:disabled").count(), 0);
  }
  if (await p.getByText("Resume", { exact: true }).count())
    await p.getByText("Resume", { exact: true }).click();
  await p.getByText("Pause", { exact: true }).click();
  const field = p.locator(".games canvas");
  await field.click();
  await field.press("Enter");
  await p.getByText("Resume", { exact: true }).click();
  await p.locator("input[type=range]").first().fill("2");
  await p.getByText("Reset ↻").click();
  await p.getByText("Gravity 1×").waitFor();
  const send = p.getByText("Send whisper");
  await send.click();
  await p.getByText("Write a message before sending.").waitFor();
  await p.locator("textarea").fill("test");
  await p.route("**/api/whisper", (r) =>
    r.fulfill({ status: 503, json: { accepted: false } }),
  );
  await send.click();
  await p.getByText(/Delivery is unavailable/).waitFor();
  await p.route("**/api/whisper", (r) =>
    r.fulfill({ json: { accepted: true } }),
  );
  await send.click();
  await p.locator(".fly").waitFor();
  await p.getByText("Back to top").click();
  await p.waitForFunction(() => scrollY === 0);
  assert.equal(
    (
      await p.request.get(url + "missing", { headers: { accept: "text/html" } })
    ).status(),
    404,
  );
  const mobile = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await mobile.addInitScript(() => {
    const old = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl" ? null : old.call(this, type, ...args);
    };
  });
  await mobile.goto(url);
  assert.equal(await mobile.locator(".intro").count(), 0);
  await checkHero(mobile);

  await mobile.reload();
  assert.equal(await mobile.locator(".intro").count(), 0);
  await checkHero(mobile);
  await mobile.locator(".menuBtn").tap();
  await mobile.locator('.menu a[href="#play"]').tap();
  await mobile.locator(".games canvas").tap();
  console.log("runtime errors", errors);
  assert.deepEqual(errors, []);
  await sharp("checks/desktop.png")
    .resize(1200, 630, { position: "top" })
    .jpeg({ quality: 90 })
    .toFile("checks/og.jpg");
  console.log("Passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
