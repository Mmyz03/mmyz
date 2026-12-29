import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("checks", { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4197, strictPort: true },
});
const browser = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: ["--hide-scrollbars"],
});
const url = "http://127.0.0.1:4197/";
const titles = {
  about: "About",
  projects: "Work",
  research: "Research",
  skills: "Tools",
  experience: "Experience",
  play: "The Fun Side",
  tree: "Whisper Tree",
  contact: "Contact",
};
try {
  for (const [device, width, height] of [
    ["desktop", 1366, 768],
    ["mobile", 390, 844],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: device === "mobile",
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/api/whisper", (r) =>
      r.fulfill({ json: { messages: [], page: 1, pages: 1 } }),
    );
    const shot = (label) =>
      p.screenshot({ path: "checks/task22-" + device + "-" + label + ".png" });
    const curtain = p.locator(".sectionCurtain[open]");
    const intro = p.locator(".intro");
    const jump = async (id) =>
      p
        .locator("#" + id)
        .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    await p.goto(url, { waitUntil: "domcontentloaded" });
    await intro.waitFor();
    assert.deepEqual(
      await intro
        .locator("span")
        .evaluateAll((els) =>
          els.map((el) => [
            el.textContent,
            el.getAnimations()[0].effect.getTiming().duration,
          ]),
        ),
      [
        ["Hello", 500],
        ["السلام عليكم", 120],
        ["नमस्कार", 120],
        ["Hola", 120],
        ["Olá", 120],
        ["Bonjour", 120],
        ["Ciao", 120],
        ["Hallo", 120],
      ],
    );
    assert.equal(await intro.locator("button").count(), 0);
    await shot("hello");
    await intro.waitFor({ state: "hidden" });
    await jump("about");
    await p.waitForTimeout(800);
    const button = p.locator(".menuBtn");
    const rect = await button.boundingBox();
    assert.equal(rect.width, 63);
    assert.equal(rect.y, 34);
    async function checkPull(control) {
      const bounds = await control.boundingBox();
      await p.mouse.move(bounds.x - 12, bounds.y - 12);
      await p.mouse.move(bounds.x + 15, bounds.y + 16);
      await p.waitForTimeout(470);
      const center = (n) =>
        n.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        });
      const disc = await center(control.locator(".magneticDisc"));
      const icon = await center(control.locator("i,svg"));
      const fixed = await center(control);
      assert.deepEqual(await control.boundingBox(), bounds);
      assert.ok(
        await control.evaluate((n) => n.classList.contains("magneticFill")),
      );
      assert.ok(icon.every((v, i) => v < disc[i] && disc[i] < fixed[i]));
      await p.mouse.move(1, 1);
      await p.waitForTimeout(460);
      assert.deepEqual(await center(control.locator("i,svg")), fixed);
    }
    if (device === "desktop") {
      await checkPull(button);
      await checkPull(p.locator(".backTop"));
    }
    await shot("floating");
    if (device === "mobile") await button.tap();
    else await button.click();
    await p.waitForTimeout(800);
    await shot("panel");
    if (device === "desktop") await checkPull(p.locator(".menuClose"));
    else assert.equal(await p.locator(".magneticFill").count(), 0);
    await p.keyboard.press("Escape");
    await p.locator(".menu").waitFor({ state: "hidden" });
    assert.ok(await button.evaluate((n) => n === document.activeElement));
    for (const [id, title] of Object.entries(titles)) {
      await jump(id);
      if (id === "play") await p.locator(".journeyCard").waitFor();
      if (id === "tree") await p.locator("textarea").waitFor();
      await p.waitForTimeout(350);
      await jump(id);
      await p.evaluate(() => scrollBy({ top: 45, behavior: "instant" }));
      const offset = () =>
        p.locator("#" + id).evaluate((el) => el.getBoundingClientRect().top);
      const before = await offset();
      await p.reload({ waitUntil: "domcontentloaded" });
      await p.waitForSelector("dialog[open]");
      assert.equal(await intro.count(), 0, id);
      assert.equal(await curtain.locator("p").textContent(), title);
      if (id === "projects") {
        await p.waitForTimeout(400);
        await shot("reload");
      }
      await curtain.waitFor({ state: "hidden" });
      assert.equal(
        await p
          .locator("#" + id)
          .evaluate((el) => getComputedStyle(el).outlineStyle),
        "none",
      );
      const after = await offset();
      console.log(device, id, before, after);
      assert.ok(Math.abs(after - before) < 2, id);
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            visualViewport.scale === 1,
        ),
      );
    }
    await p.emulateMedia({ reducedMotion: "reduce" });
    await jump("projects");
    await p.reload();
    await p.locator("#projects").waitFor();
    assert.equal(await p.locator("dialog[open]").count(), 0);
    assert.ok(
      Math.abs(
        await p
          .locator("#projects")
          .evaluate((el) => el.getBoundingClientRect().top),
      ) < 2,
    );
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.goto("about:blank");
    await p.goto(url);
    await intro.waitFor();
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
