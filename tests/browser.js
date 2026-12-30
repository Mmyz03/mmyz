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
import { mockRedis } from "./mock-redis.js";
delete process.env.VERCEL;
const db = await mockRedis();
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
    if (m.type() !== "error") return;
    if (
      m.location().url === url + "api/whisper" &&
      /status of (401|429|503)\b/.test(m.text())
    )
      return;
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
  const loaded = await p.goto(url);
  assert.match(
    loaded.headers()["content-security-policy"],
    /frame-ancestors .none./,
  );
  assert.equal(loaded.headers()["x-content-type-options"], "nosniff");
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
  assert.equal(await p.locator(".cursor").count(), 0);
  assert.equal(
    await p.locator("header").evaluate((el) => getComputedStyle(el).cursor),
    "auto",
  );
  assert.equal(
    await p.locator(".menuBtn").evaluate((el) => getComputedStyle(el).cursor),
    "pointer",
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
  async function checkWave(page, mobile) {
    const greeting = page.locator("nav button.logo");
    const before = await page.evaluate(() => [
      location.href,
      scrollY,
      performance.timeOrigin,
    ]);
    const left = (await greeting.boundingBox()).x;
    if (mobile) await greeting.tap();
    else await greeting.click();
    await page.waitForTimeout(350);
    assert.ok(
      await greeting
        .locator("span")
        .evaluate((el) =>
          el
            .getAnimations()
            .some(
              (a) => a.animationName === "wave" && a.playState === "running",
            ),
        ),
    );
    assert.equal((await greeting.boundingBox()).x, left);
    assert.equal(
      await page.locator(".intro, .sectionCurtain[open]").count(),
      0,
    );
    assert.deepEqual(
      await page.evaluate(() => [
        location.href,
        scrollY,
        performance.timeOrigin,
      ]),
      before,
    );
  }
  await checkWave(touch, true);
  await checkHero(touch);
  await replayFromCurrentPosition(touch);
  await touch.close();
  await p.mouse.wheel(0, 470);
  await p.waitForFunction(() => scrollY > 400);
  await p.waitForTimeout(850);
  assert.ok(await p.locator("nav .logo").isVisible());
  assert.ok(await p.locator(".backTop").isVisible());
  await checkWave(p, false);
  await p.screenshot({ path: "checks/hero-about.png" });
  await p.locator('nav [href="#about"]').click();
  await p.locator(".sectionCurtain").waitFor({ state: "hidden" });
  await p.waitForFunction(
    () =>
      Math.abs(document.querySelector("#about").getBoundingClientRect().top) <
      1,
  );
  await p.waitForTimeout(250);
  const paused = await p.evaluate(() => window.framesDrawn);
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => window.framesDrawn), paused);
  assert.ok(await p.locator("nav .logo").isHidden());
  await p.locator(".backTop").click();
  await p.locator(".sectionCurtain[open]").waitFor();
  assert.equal(
    await p.locator(".sectionCurtain p").textContent(),
    "Back to the Beginning",
  );
  await p.locator(".sectionCurtain").waitFor({ state: "hidden" });
  await p.waitForFunction(() => scrollY === 0);
  await checkHero(p);
  await p.locator(".backTop").waitFor({ state: "hidden" });
  assert.ok(await p.locator("nav .logo").isVisible());
  assert.equal(await p.evaluate(() => document.activeElement.id), "top");
  await p.locator('nav [href="#about"]').click();
  await p.locator(".sectionCurtain").waitFor({ state: "hidden" });
  await p.waitForFunction(
    () =>
      Math.abs(document.querySelector("#about").getBoundingClientRect().top) <
      1,
  );
  assert.equal(await p.locator("#about a,header .scrollCue").count(), 0);
  assert.doesNotMatch(await p.locator("header").innerText(), /Scroll down|↓/i);
  assert.equal(await p.locator(".progress").count(), 0);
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
  assert.equal(new URL(p.url()).hash, "#about");
  // A manually reached section wins over the old fragment.
  await p
    .locator("#projects")
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await p.reload();
  await p.locator(".sectionCurtain[open]").waitFor();
  assert.equal(await p.locator(".sectionCurtain p").textContent(), "Work");
  assert.equal(await p.locator(".intro").count(), 0);
  await p.locator(".sectionCurtain").waitFor({ state: "hidden" });
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await replayFromCurrentPosition(p);
  await replayFromCurrentPosition(p);
  await p.reload();
  await p.locator(".intro").waitFor();
  await p.keyboard.press("Escape");
  await p.locator(".intro").waitFor({ state: "detached" });
  await checkHero(p);

  await p
    .locator("#about")
    .evaluate((n) => n.scrollIntoView({ behavior: "instant" }));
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
  assert.equal(await p.locator("#projects .workList button").count(), 8);
  for (const href of await p
    .locator('a[href^="#"]')
    .evaluateAll((list) => list.map((a) => a.hash)))
    assert.equal(await p.locator(href).count(), 1);
  assert.equal(await p.locator("a[download]").count(), 0);
  assert.equal(await p.getByText("View Résumé", { exact: true }).count(), 1);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  for (const link of await p
    .locator("#research .actions a, #play .actions a")
    .all()) {
    await link.hover({ position: { x: 8, y: 12 } });
    assert.deepEqual(
      await link.evaluate((n) => {
        const css = getComputedStyle(n);
        return [
          css.textDecorationLine,
          css.borderBottomWidth,
          parseFloat(n.style.translate) < 0,
        ];
      }),
      ["none", "0px", true],
    );
    await p.mouse.move(1, 1);
    assert.equal(await link.evaluate((n) => n.style.translate), "");
  }
  await p.locator("#contact .magnet").hover();
  assert.notEqual(
    await p.locator("#contact .magnet").evaluate((e) => e.style.translate),
    "",
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await p.locator("#research .actions a").count(), 1);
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
    } else await p.locator('.board button[aria-label$=" O"]').waitFor();
    await p.getByText("Restart").click();
    assert.equal(await p.locator(".board button:disabled").count(), 0);
  }
  await p.locator(".journeyCard").click();
  await p.locator(".journeyDialog .caseBar button").click();
  await p.locator(".journeyDialog").waitFor({ state: "hidden" });
  const send = p.getByText("Send Whisper");
  for (const field of await p.locator(".grove .sender,.grove textarea").all()) {
    await field.focus();
    assert.deepEqual(
      await field.evaluate((n) => {
        const css = getComputedStyle(n);
        return [css.outlineStyle, css.outlineColor];
      }),
      ["solid", "rgb(121, 91, 57)"],
    );
  }
  const checkSend = async () =>
    assert.deepEqual(
      await send.evaluate((n) => {
        const css = getComputedStyle(n);
        return [css.backgroundColor, css.color, css.opacity];
      }),
      ["rgb(0, 0, 0)", "rgb(255, 255, 255)", "1"],
    );
  await checkSend();
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await send.hover({ position: { x: 12, y: 16 } });
  await p.waitForTimeout(370);
  assert.ok(await send.evaluate((n) => parseFloat(n.style.translate) < 0));
  await checkSend();
  await p.mouse.down();
  await checkSend();
  await p.mouse.up();
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.getByText("Write a message before sending.").waitFor();
  await p
    .locator("textarea")
    .fill("A quiet place to pause. Thank you for sharing your work.");
  await p.route("**/api/whisper", (r) =>
    r.fulfill({ status: 503, json: { saved: false } }),
  );
  await send.click();
  await p.getByText(/Submissions are unavailable/).waitFor();
  assert.equal(await p.locator(".fly").count(), 0);
  await p.route("**/api/whisper", (r) =>
    r.fulfill({ status: 429, json: { saved: false } }),
  );
  await send.click();
  await p.getByText(/Please wait before sending/).waitFor();
  assert.equal(await p.locator(".fly").count(), 0);
  await p.route("**/api/whisper", (r) => r.fulfill({ json: { saved: false } }));
  await send.click();
  await p.getByText(/Couldn’t send/).waitFor();
  assert.equal(await p.locator(".fly").count(), 0);
  assert.equal(
    await p.locator("textarea").inputValue(),
    "A quiet place to pause. Thank you for sharing your work.",
  );
  let accept;
  const pending = new Promise((resolve) => {
    accept = resolve;
  });
  await p.route("**/api/whisper", async (r) => {
    await pending;
    await r.continue();
  });
  await send.click();
  await p.getByText("Sending…", { exact: true }).first().waitFor();
  assert.equal(await p.locator(".fly").count(), 0);
  assert.ok(await p.locator("#tree form button").isDisabled());
  await p.emulateMedia({ reducedMotion: "no-preference" });
  accept();

  await p.locator(".fly").waitFor();
  await p.unroute("**/api/whisper");
  assert.equal(await p.locator(".letter").count(), 0);
  assert.equal(
    await p
      .locator(".fly")
      .evaluate((el) => getComputedStyle(el).animationName),
    "fall",
  );
  await p
    .locator(".fly")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await p.emulateMedia({ reducedMotion: "reduce" });
  async function signIn(page) {
    await page.locator(".treeDialog input").fill(db.password);
    assert.ok(await page.locator(".backTop").isHidden());
    await page.getByText("Sign in", { exact: true }).click();
    await page.locator(".review").first().waitFor();
  }
  async function dismiss(page) {
    await page.locator(".treeDialog").getByText("Close ×").click();
  }
  async function audit(page) {
    const v = (
      await new AxeBuilder({ page })
        .include(".treeDialog")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations;
    assert.deepEqual(
      v.map((x) => x.id),
      [],
    );
  }
  await p.keyboard.press("Control+Shift+m");
  await signIn(p);
  await p.getByText("Approve", { exact: true }).click();
  await p.locator(".review").getByText("Hide").waitFor();
  await p.locator(".letter").waitFor();
  await p.getByText("Log out").click();
  await p.locator(".treeDialog input").waitFor();
  await dismiss(p);
  await p.locator(".letter").click();
  await p.locator(".treeDialog h3").getByText("Anonymous").waitFor();
  await audit(p);
  assert.ok(await p.locator(".backTop").isHidden());
  await p.keyboard.press("Escape");
  await p.locator("#tree").screenshot({
    style: ".skip{visibility:hidden}",
    path: "checks/task05-desktop.png",
  });
  assert.equal(await p.locator("textarea").inputValue(), "");
  assert.equal(
    await p.locator(".email").getAttribute("href"),
    "mailto:mohammadmayiz9060@gmail.com",
  );
  const paper = await p.getByText("View Research Paper").getAttribute("href");
  const pdf = await p.request.get(new URL(paper, url).href);
  assert.equal(pdf.headers()["content-type"], "application/pdf");
  assert.ok((await pdf.body()).toString("ascii", 0, 5) === "%PDF-");
  for (const a of await p.locator('a[target="_blank"]').all())
    assert.match(await a.getAttribute("rel"), /noopener/);
  await p.getByRole("button", { name: "Back to top" }).click();
  await p.waitForFunction(() => scrollY === 0);
  assert.equal(
    (
      await p.request.get(url + "missing", { headers: { accept: "text/html" } })
    ).status(),
    404,
  );
  const missing = await browser.newPage({ reducedMotion: "reduce" });
  assert.equal((await missing.goto(url + "missing")).status(), 404);
  await missing.locator('a[href="/"]').click();
  await missing.locator("#top").waitFor();
  await missing.close();
  const mobileContext = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const mobile = await mobileContext.newPage();
  mobile.on("pageerror", (e) => errors.push(e.message));
  mobile.setDefaultTimeout(8000);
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
  await mobile.locator(".journeyCard").tap();
  await mobile.locator(".journeyDialog .caseBar button").tap();
  await mobile.locator(".journeyDialog").waitFor({ state: "hidden" });
  await mobile.locator(".letter").tap();
  await mobile.locator(".treeDialog h3").waitFor();
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: "checks/task05-card.png" });
  await dismiss(mobile);
  await mobile.locator(".sender").fill("Noor");
  await mobile
    .locator("textarea")
    .fill("The little notes in the branches are my favourite detail.");
  await mobile.locator("#tree form button").tap();
  await mobile.locator(".fly").waitFor();
  assert.equal(
    await mobile
      .locator(".fly")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  const heading = mobile.locator("#tree h2");
  await heading.scrollIntoViewIfNeeded();
  for (let i = 0; i < 5; i++) await heading.tap();
  assert.equal(await mobile.locator("dialog[open]").count(), 0);
  for (let i = 0; i < 5; i++) await mobile.locator("#tree .boughs").tap();
  await signIn(mobile);
  await mobile.getByText("Approve", { exact: true }).tap();
  await mobile.getByText("2 total · 0 pending").waitFor();
  await mobile.screenshot({ path: "checks/task05-dashboard.png" });
  await audit(mobile);
  for (const width of [320, 768, 1024, 390]) {
    await mobile.setViewportSize({ width, height: 844 });
    assert.ok(
      await mobile
        .locator(".treeDialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
  }
  await dismiss(mobile);
  await mobile.locator(".letter").nth(1).waitFor();
  await mobile.locator("#tree").screenshot({
    style: ".skip{visibility:hidden}",
    path: "checks/task05-mobile.png",
  });
  await mobile.reload();
  await mobile.locator("#tree").scrollIntoViewIfNeeded();
  await mobile.getByLabel("Read note from Noor").tap();
  await mobile.locator(".treeDialog h3").getByText("Noor").waitFor();
  await dismiss(mobile);
  await mobile.keyboard.press("Control+Shift+m");
  const row = mobile.locator(".review").filter({ hasText: "Noor" });
  await row.getByText("Hide").tap();
  await mobile.getByLabel("Read note from Noor").waitFor({ state: "detached" });
  await row.getByText("Restore to pending").tap();
  await row.getByText("Hide").waitFor();
  await row.getByText("Delete", { exact: true }).tap();
  await row.getByText("Confirm delete").tap();
  await row.waitFor({ state: "detached" });
  await mobile.getByText("Log out").tap();
  await mobile.locator(".treeDialog input").waitFor();
  await dismiss(mobile);
  await mobile.emulateMedia({ reducedMotion: "no-preference" });
  const text = "<img src=x onerror=alert(1)>";
  await mobile.locator("textarea").fill(text);
  await mobile.locator("#tree form button").tap();
  await mobile.locator(".fly").waitFor();
  assert.equal(
    await mobile
      .locator(".fly")
      .evaluate((el) => getComputedStyle(el).animationName),
    "fall",
  );
  await mobile
    .locator(".fly")
    .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await mobile.keyboard.press("Control+Shift+m");
  await signIn(mobile);
  await mobile.locator(".filters").getByText("pending").tap();
  const testNote = mobile.locator(".review").filter({ hasText: text });
  await testNote.getByText("Approve", { exact: true }).tap();
  await mobile.getByText("No messages here.").waitFor();
  await dismiss(mobile);
  await mobile.locator(".letter").first().tap();
  await mobile
    .locator(".treeDialog p")
    .getByText(text, { exact: true })
    .waitFor();
  assert.equal(await mobile.locator(".treeDialog img").count(), 0);
  await dismiss(mobile);
  console.log("runtime errors", errors);
  assert.deepEqual(errors, []);
  await sharp("checks/desktop.png")
    .resize(1200, 630, { position: "top" })
    .jpeg({ quality: 90 })
    .toFile("checks/og.jpg");
  console.log("Passed");
} finally {
  db.close();
  await browser.close();
  server.httpServer.close();
}
