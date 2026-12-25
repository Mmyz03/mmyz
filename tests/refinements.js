import { createServer, preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";

mkdirSync("checks", { recursive: true });

const host = "127.0.0.1";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const dev = await createServer({
  server: { host, port: 4190, strictPort: true },
});
await dev.listen();
const prod = await preview({ preview: { host, port: 4191, strictPort: true } });
try {
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  await ctx.route("**/api/whisper", (route) =>
    route.fulfill({ json: { messages: [], page: 1, pages: 1 } }),
  );
  const p = await ctx.newPage();
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  for (const port of [4190, 4191]) {
    const url = "http://" + host + ":" + port + "/";
    await p.goto(url);
    assert.equal(await p.locator("[download]").count(), 0);
    assert.deepEqual(
      await p.locator("#research .actions a").allTextContents(),
      ["View Research Paper ↗"],
    );
    for (const [selector, name] of [
      ["#research .actions a", "Research_Paper.pdf"],
      ["#about .pill", "Mayiz-Mohtesham-Resume.pdf"],
      ["#contact .pill", "Mayiz-Mohtesham-Resume.pdf"],
    ]) {
      const target = url + name;
      const link = p.locator(selector);
      assert.equal(await link.getAttribute("target"), "_blank");
      const response = ctx.waitForEvent("response", (r) => r.url() === target, {
        timeout: 8000,
      });
      const tab = p.waitForEvent("popup");
      await link.click();
      const [pdf, viewer] = await Promise.all([response, tab]);
      assert.equal(pdf.status(), 200);
      assert.match(pdf.headers()["content-type"], /application\/pdf/);
      await viewer.waitForURL(target, { waitUntil: "commit", timeout: 8000 });
      // Use Chrome's own PDF toolbar, never a site download shortcut.
      const isViewer = (frame) => frame.url().startsWith("chrome-extension://");
      const toolbar =
        viewer.frames().find(isViewer) ??
        (await viewer.waitForEvent("framenavigated", {
          predicate: isViewer,
          timeout: 7000,
        }));
      const save = toolbar.locator("#save");
      await save.waitFor({ timeout: 7000 });
      const [file] = await Promise.all([
        viewer.waitForEvent("download", { timeout: 8000 }),
        save.click(),
      ]);
      assert.equal(file.suggestedFilename(), name);
      assert.ok(
        readFileSync(await file.path()).equals(readFileSync("public/" + name)),
      );
      await viewer.close();
    }
    assert.equal(
      (
        await p.request.get(url + "missing.pdf", {
          headers: { accept: "text/html" },
        })
      ).status(),
      404,
    );
    console.log(port, "Both PDF viewers, toolbar downloads and 404 passed");
  }
  await p.locator("#tree").scrollIntoViewIfNeeded();
  await p.locator(".grove").waitFor();
  await p.evaluate(() =>
    Promise.all(
      [...document.images].map((img) => {
        img.loading = "eager";
        return img.decode();
      }),
    ),
  );
  for (const id of ["about", "projects", "contact", "research"]) {
    await p.locator('nav [href="#' + id + '"]').click();
    await p.waitForFunction((id) => location.hash === "#" + id, id);
    assert.ok(
      (
        await p
          .locator("#" + id + " h2")
          .first()
          .boundingBox()
      ).y >= 56,
    );
  }
  const paper = p.locator("#research img");
  const transform = () =>
    paper.evaluate((el) => getComputedStyle(el).transform);
  const rest = await transform();
  await paper.hover();
  assert.equal(await transform(), rest);
  await p.mouse.move(0, 0);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.waitForTimeout(450);
  const normal = await transform();
  const box = await paper.boundingBox();
  await p.mouse.move(box.x + box.width * 0.77, box.y + box.height * 0.25);
  await p.waitForTimeout(500);
  const tilt = await transform();
  assert.match(tilt, /matrix3d/);
  assert.ok((await paper.boundingBox()).width > box.width * 1.03);
  await p.screenshot({ path: "checks/task07-research.png" });
  await p.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.74);
  await p.waitForTimeout(430);
  assert.notEqual(await transform(), tilt);
  await p.mouse.move(0, 0);
  await p.waitForTimeout(430);
  assert.equal(await transform(), normal);
  await p.emulateMedia({ reducedMotion: "reduce" });
  const profiles = [
    "https://github.com/Mmyz03",
    "https://www.linkedin.com/in/mohammed-mayiz-mohtesham-800a6237a/",
    "https://www.instagram.com/__mmyz/",
    "https://discord.com/users/817146827409326180",
  ];
  const contact = p.locator("#contact .actions a");
  assert.deepEqual(await contact.allTextContents(), [
    "GitHub ↗",
    "LinkedIn ↗",
    "Instagram ↗",
    "Discord ↗",
    "View Résumé ↗",
  ]);
  assert.equal(
    await p.locator("footer .logo").textContent(),
    "bbye-until next time",
  );
  assert.deepEqual(await p.locator("footer a").allTextContents(), [
    "GitHub ↗",
    "LinkedIn ↗",
    "Back to top ↑",
  ]);
  await p.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      window.copied = true;
    };
  });
  for (const [i, href] of profiles.entries()) {
    const link = contact.nth(i);
    assert.equal(await link.getAttribute("href"), href);
    assert.equal(await link.getAttribute("rel"), "noopener noreferrer");
    if (i >= 2)
      assert.equal(await p.locator('a[href="' + href + '"]').count(), 1);
    await ctx.route(href, (r) => r.fulfill({ body: "Test destination" }));
    const popup = p.waitForEvent("popup");
    await link.click();
    const profile = await popup;
    assert.equal(profile.url(), href);
    await profile.close();
  }
  assert.equal(await p.evaluate(() => !!window.copied), false);
  await p.bringToFront();
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await p.mouse.move(0, 0);
  await p.screenshot({ path: "checks/task07-contact-footer.png" });
  for (const [width, height] of [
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
    await p.setViewportSize({ width, height });
    const problems = await p.evaluate(async () => {
      const failures = [];
      const bar = document.querySelector("nav");
      for (const el of document.querySelectorAll(
        "main section[id],#experience,footer",
      )) {
        el.scrollIntoView({ behavior: "instant" });
        await new Promise(requestAnimationFrame);
        if (
          bar.getBoundingClientRect().top !== 0 ||
          document.elementFromPoint(innerWidth / 2, 20)?.closest("nav") !== bar
        )
          failures.push("bar " + el.id);
        if (
          el.id === "research" &&
          el.querySelector("img").getBoundingClientRect().top < 56
        )
          failures.push("paper clipped");
        if (el.querySelector("h2")?.getBoundingClientRect().top < 56)
          failures.push("heading " + el.id);
      }
      for (const el of document.querySelectorAll(
        "footer .logo,footer a,#contact .actions a,#research .actions a,#research img",
      )) {
        const rect = el.getBoundingClientRect();
        if (
          rect.left < 0 ||
          rect.right > innerWidth ||
          el.scrollWidth > el.clientWidth + 1
        )
          failures.push(el.className || el.tagName);
      }
      const boxes = [...document.querySelectorAll("#contact .actions a")].map(
        (el) => el.getBoundingClientRect(),
      );
      if (
        innerWidth >= 768 &&
        boxes.some(
          (b) =>
            Math.abs(b.top + b.bottom - (boxes[0].top + boxes[0].bottom)) > 2,
        )
      )
        failures.push("contact alignment");
      if (
        boxes.some((b, i) =>
          boxes
            .slice(i + 1)
            .some(
              (c) =>
                b.left < c.right &&
                b.right > c.left &&
                b.top < c.bottom &&
                b.bottom > c.top,
            ),
        )
      )
        failures.push("contact overlap");
      if (document.documentElement.scrollWidth > innerWidth)
        failures.push("overflow");
      return failures;
    });
    assert.deepEqual(problems, [], width + " " + problems);
    if (width === 768) await p.screenshot({ path: "checks/task07-tablet.png" });
  }
  const phone = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  await phone.route("**/api/whisper", (route) =>
    route.fulfill({ json: { messages: [], page: 1, pages: 1 } }),
  );
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.goto("http://127.0.0.1:4191/");
  await phone.locator(".menuBtn").tap();
  await phone.locator('.menu a[href="#research"]').click();
  await phone.locator(".menu").waitFor({ state: "hidden" });
  await phone.locator("#research img").evaluate((el) => el.decode());
  await phone.waitForTimeout(350);
  await phone.emulateMedia({ reducedMotion: "no-preference" });
  await phone.locator("#research img").tap();
  assert.equal(
    await phone.locator("#research img").evaluate((el) => el.style.transform),
    "",
  );
  await phone.waitForTimeout(450);
  await phone.screenshot({ path: "checks/task07-mobile-research.png" });
  await phone.emulateMedia({ reducedMotion: "reduce" });
  await phone.locator("footer").scrollIntoViewIfNeeded();
  await phone.waitForTimeout(400);
  await phone.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await phone.screenshot({ path: "checks/task07-mobile-contact-footer.png" });
  for (const href of profiles.slice(2)) {
    await phone
      .context()
      .route(href, (r) => r.fulfill({ body: "Test destination" }));
    const popup = phone.waitForEvent("popup");
    await phone.locator('a[href="' + href + '"]').tap();
    const tab = await popup;
    assert.equal(tab.url(), href);
    await tab.close();
  }
  assert.deepEqual(errors, []);
  console.log("Navigation, tilt, social actions and 16 viewports passed");
} finally {
  await browser.close();
  await dev.close();
  prod.httpServer.close();
}
