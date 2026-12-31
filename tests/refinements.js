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
      ["View Research Paper"],
    );
    for (const [selector, name] of [
      ["#research .actions a", "Research_Paper.pdf"],
      ["nav a[href$='.pdf']", "Mayiz-Mohtesham-Resume.pdf"],
      ["#contact .pill", "Mayiz-Mohtesham-Resume.pdf"],
    ]) {
      if (selector.startsWith("nav"))
        await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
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

  const title = "Tools";
  assert.equal(await p.locator("#skills h2").textContent(), "Tools");
  assert.deepEqual(
    (await p.locator("nav a:not(.logo)").allTextContents()).map((text) =>
      text.trim(),
    ),
    [
      "About",
      "Work",
      "Research",
      title,
      "The Fun Side",
      "Whisper Tree",
      "Contact",
      "Résumé",
    ],
  );
  async function checkTools(page, device) {
    const capture = (part) =>
      page.screenshot({
        path: "checks/task20-" + device + "-" + part + ".png",
      });
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.locator("nav .logo").waitFor();
    await page.waitForTimeout(400);
    await capture("header");
    const mobile = device === "mobile";
    const activate = (el) => (mobile ? el.tap() : el.click());
    assert.equal(
      await page.locator(".menuBtn").isVisible(),
      device !== "desktop",
    );
    if (!mobile)
      await page
        .locator("#about")
        .evaluate((n) => n.scrollIntoView({ behavior: "instant" }));
    await activate(page.locator(".menuBtn"));
    const link = page.locator('.menu a[href="#skills"]');
    assert.equal(await link.textContent(), title);
    await page.waitForTimeout(450);
    const box = await page.locator(".menu").boundingBox();
    assert.ok(Math.abs(box.x + box.width - page.viewportSize().width) < 1);
    if (!mobile) {
      assert.ok(
        Math.abs(box.width - Math.max(360, page.viewportSize().width * 0.38)) <
          1,
      );
      assert.equal(
        await page.locator(".menu a[aria-current]").textContent(),
        "About",
      );
    }
    await capture("menu");
    await activate(link);
    await page.locator(".menu").waitFor({ state: "hidden" });
    await page.waitForFunction(
      () =>
        location.hash === "#skills" &&
        Math.abs(
          document.querySelector("#skills").getBoundingClientRect().top - 20,
        ) < 2,
    );
    await page.waitForTimeout(450);
    const heading = await page.locator("#skills h2").boundingBox();
    assert.ok(heading.y >= 56 && heading.y < page.viewportSize().height);
    await capture("tools");
    for (const id of ["about", "contact"]) {
      await page
        .locator("#" + id)
        .evaluate((n) => n.scrollIntoView({ behavior: "instant" }));
      await page.waitForTimeout(900);
      if (id === "contact") {
        await page.locator(".grove").waitFor();
        await page
          .locator("#contact")
          .evaluate((n) => n.scrollIntoView({ behavior: "instant" }));
        await page.waitForTimeout(400);
        const box = await page.locator("#contact .pill").boundingBox();
        assert.ok(
          box.y > 56 && box.y + box.height <= page.viewportSize().height,
        );
      }
      await capture(id);
    }
  }
  await checkTools(p, "desktop");
  for (const id of ["about", "projects", "skills", "contact", "research"]) {
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await p.locator('nav:not(.pastHero) [href="#' + id + '"]').click();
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
  async function checkPreviewPress(page, press) {
    const preview = page.locator(".paperPreview");
    assert.equal(await page.locator("#research a").count(), 1);
    const location = () =>
      page.evaluate(() => [
        window.location.href,
        performance.timeOrigin,
        scrollY,
      ]);
    const before = await location();
    let opened = false;
    const onPopup = () => {
      opened = true;
    };
    page.on("popup", onPopup);
    await press();
    await page.waitForFunction(
      () =>
        Number(
          getComputedStyle(document.querySelector(".paperPreview")).scale,
        ) < 1,
      null,
      { timeout: 2000 },
    );
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector(".paperPreview")).scale ===
        "none",
      null,
      { timeout: 2000 },
    );
    page.off("popup", onPopup);
    assert.equal(opened, false);
    assert.deepEqual(await location(), before);
    assert.equal(
      await preview.evaluate(
        (el) => getComputedStyle(el).webkitTapHighlightColor,
      ),
      "rgba(0, 0, 0, 0)",
    );
  }
  await checkPreviewPress(p, () =>
    p.mouse.click(box.x + box.width * 0.77, box.y + box.height * 0.25),
  );
  await p.screenshot({ path: "checks/task08-research.png" });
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
    "GitHub",
    "LinkedIn",
    "Instagram",
    "Discord",
    "View Résumé",
  ]);
  assert.equal(
    await p.locator("footer .farewell").textContent(),
    "bbye-until next time",
  );
  assert.equal(await p.locator("footer a,footer button").count(), 0);
  assert.equal(
    await p
      .locator("footer .farewell")
      .evaluate((el) => getComputedStyle(el).fontWeight),
    "400",
  );
  assert.equal(await p.getByRole("button", { name: "Back to top" }).count(), 1);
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
  await p.screenshot({ path: "checks/task08-contact-footer.png" });
  await p.locator(".backTop").press("Enter");
  await p.waitForFunction(() => scrollY === 0);
  await p.locator(".backTop").waitFor({ state: "hidden" });
  assert.equal(await p.locator(".intro").count(), 0);
  await p.screenshot({ path: "checks/task08-hero.png" });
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
    [640, 320],
    [979, 768],
    [980, 768],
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
      const greeting = bar.querySelector(".logo"),
        arrow = document.querySelector(".backTop");
      const settle = async () => {
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      };
      scrollTo(0, 0);
      await settle();
      const positions = () =>
        [...bar.querySelectorAll("a:not(.logo),button")].map(
          (el) => el.getBoundingClientRect().x,
        );
      const start = positions();
      const tools = bar.querySelector('[href="#skills"]');
      if (Boolean(tools.offsetWidth) !== innerWidth >= 980)
        failures.push("tools visibility");
      const items = [...bar.children]
        .filter(
          (el) =>
            el.offsetWidth && getComputedStyle(el).visibility === "visible",
        )
        .map((el) => el.getBoundingClientRect());
      if (
        items.some(
          (r, i) =>
            r.height > (innerWidth < 980 ? 63 : 56) ||
            r.left < 0 ||
            r.right > innerWidth ||
            (i && items[i - 1].right >= r.left),
        )
      )
        failures.push("header spacing");
      if (
        Math.abs(
          items.at(-1).right -
            innerWidth +
            (innerWidth >= 980
              ? parseFloat(getComputedStyle(bar).paddingRight)
              : parseFloat(
                  getComputedStyle(bar.querySelector(".menuBtn")).right,
                )),
        ) > 1
      )
        failures.push("right alignment");
      if (
        getComputedStyle(greeting).visibility !== "visible" ||
        getComputedStyle(arrow).visibility !== "hidden"
      )
        failures.push("hero");
      scrollTo(0, innerHeight / 2);
      await settle();
      if (
        getComputedStyle(greeting).visibility !== "visible" ||
        JSON.stringify(positions()) !== JSON.stringify(start) ||
        getComputedStyle(arrow).visibility !== "visible"
      )
        failures.push("partial hero");
      const corner = arrow.getBoundingClientRect();
      if (
        corner.width < 44 ||
        corner.height < 44 ||
        corner.right > innerWidth ||
        corner.bottom > innerHeight
      )
        failures.push("arrow bounds");
      for (const el of document.querySelectorAll(
        "main section[id],#experience,footer",
      )) {
        el.scrollIntoView({ behavior: "instant" });
        await settle();
        if (
          getComputedStyle(greeting).visibility !== "hidden" ||
          (tools.offsetWidth &&
            getComputedStyle(tools).visibility !== "hidden") ||
          getComputedStyle(bar.querySelector(".menuBtn")).visibility !==
            "visible"
        )
          failures.push("greeting or alignment " + el.id);
        const a = arrow.getBoundingClientRect();
        if (
          a.top !== corner.top ||
          a.left !== corner.left ||
          !arrow.contains(document.elementFromPoint(a.x + 22, a.y + 22))
        )
          failures.push("floating arrow " + el.id);
        if (
          bar.getBoundingClientRect().top !== 0 ||
          !bar.classList.contains("pastHero")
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
        "footer .farewell,footer a,#contact .actions a,#research .actions a,#research img",
      )) {
        const rect = el.getBoundingClientRect();
        if (
          rect.left < 0 ||
          rect.right > innerWidth ||
          el.scrollWidth > el.clientWidth + 1
        )
          failures.push(el.className || el.tagName);
      }
      for (const control of document.querySelectorAll(
        ".games button:not(.journeyCard),.journeyCopy > span,.games select,.grove form,footer span",
      )) {
        if (control.getBoundingClientRect().right > corner.left)
          failures.push("arrow clearance " + control.tagName);
      }
      const card = document
        .querySelector(".journeyCard")
        .getBoundingClientRect();
      if (
        card.width <
          (innerWidth <= 760
            ? innerWidth * 0.85
            : document.querySelector(".games").clientWidth * 0.56) ||
        card.right > innerWidth
      )
        failures.push("dashboard sizing");
      const footer = document.querySelector("footer");
      if (
        footer.textContent.trim() !== "bbye-until next time" ||
        Math.abs(
          footer.getBoundingClientRect().left +
            footer.offsetWidth / 2 -
            footer.querySelector(".farewell").getBoundingClientRect().left -
            footer.querySelector(".farewell").offsetWidth / 2,
        ) > 1
      )
        failures.push(
          "footer " +
            footer.outerHTML +
            " " +
            getComputedStyle(footer).justifyContent,
        );
      if (
        !document
          .querySelector("#experience")
          .textContent.includes("Web Development — Personal Projects")
      )
        failures.push("experience");
      if (
        !document.querySelector(".canopy canvas").width ||
        getComputedStyle(document.querySelector(".canopy")).pointerEvents !==
          "none"
      )
        failures.push("canopy");
      for (const el of document.querySelectorAll(
        "h1,h2,h3,p,a,button,textarea,input,select,small,footer",
      ))
        if (!getComputedStyle(el).fontFamily.includes("Times New Roman"))
          failures.push(el.tagName + " font");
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
    if (width === 768) await checkTools(p, "tablet");
    if (width === 768) await p.screenshot({ path: "checks/task08-tablet.png" });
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
  await phone.locator(".portrait img").evaluate((el) => el.decode());
  await phone.screenshot({ path: "checks/task08-mobile-hero.png" });
  await phone.emulateMedia({ reducedMotion: "no-preference" });
  await checkTools(phone, "mobile");
  await phone.locator(".menuBtn").tap();
  const resume = phone.locator('.menu a[href$=".pdf"]');
  assert.equal(await resume.textContent(), "Résumé");
  const [viewer] = await Promise.all([
    phone.waitForEvent("popup"),
    resume.tap(),
  ]);
  await viewer.waitForURL("http://127.0.0.1:4191/Mayiz-Mohtesham-Resume.pdf", {
    waitUntil: "commit",
    timeout: 8000,
  });
  await viewer.close();
  await phone.locator(".menu").waitFor({ state: "hidden" });
  await phone.emulateMedia({ reducedMotion: "reduce" });
  await phone.locator(".menuBtn").tap();
  await phone.locator('.menu a[href="#research"]').click();
  await phone.locator(".menu").waitFor({ state: "hidden" });
  await phone.locator("#research img").evaluate((el) => el.decode());
  await phone.waitForTimeout(350);
  await phone.emulateMedia({ reducedMotion: "no-preference" });
  const previewImage = phone.locator(".paperPreview");
  const paperHref = await phone
    .locator("#research .actions a")
    .getAttribute("href");

  await previewImage.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const rect = await previewImage.boundingBox();
  const point = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  const session = await phone.context().newCDPSession(phone);
  const touch = (type, touchPoints) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints });
  const beforeScroll = await phone.evaluate(() => scrollY);
  let popups = 0;
  phone.on("popup", () => popups++);
  await touch("touchStart", [point]);
  await phone.waitForFunction(
    () =>
      Number(getComputedStyle(document.querySelector(".paperPreview")).scale) <
      1,
  );
  await touch("touchMove", [{ ...point, y: point.y - 90 }]);
  await touch("touchEnd", []);
  await phone.waitForFunction((y) => scrollY > y, beforeScroll);
  await phone.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".paperPreview")).scale ===
      "none",
  );
  assert.equal(popups, 0);
  await phone.waitForTimeout(400);
  await checkPreviewPress(phone, () =>
    phone.touchscreen.tap(point.x, point.y - 90),
  );
  assert.equal(popups, 0);
  const [paperTab] = await Promise.all([
    phone.waitForEvent("popup"),
    phone.locator("#research .actions a").tap(),
  ]);
  await paperTab.waitForURL(new URL(paperHref, phone.url()).href, {
    waitUntil: "commit",
    timeout: 8000,
  });
  assert.equal(popups, 1);
  await paperTab.close();
  assert.equal(
    await phone.locator("#research img").evaluate((el) => el.style.transform),
    "",
  );
  await phone.waitForTimeout(450);
  await phone.screenshot({ path: "checks/task08-mobile-research.png" });
  await phone.emulateMedia({ reducedMotion: "reduce" });
  await phone.locator("footer").scrollIntoViewIfNeeded();
  await phone.waitForTimeout(400);
  await phone.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await phone.screenshot({ path: "checks/task08-mobile-contact-footer.png" });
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
  await phone.locator(".menuBtn").tap();
  await phone.locator(".menu").waitFor();
  assert.ok(await phone.locator(".backTop").isHidden());
  await phone.locator(".menu button").tap();
  await phone.locator(".backTop").tap();
  await phone.waitForFunction(() => scrollY === 0);
  await phone.locator(".backTop").waitFor({ state: "hidden" });
  assert.ok(await phone.locator("nav .logo").isVisible());
  assert.equal(await phone.locator(".intro").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Navigation, tilt, social actions and 17 viewports passed");
} finally {
  await browser.close();
  await dev.close();
  prod.httpServer.close();
}
