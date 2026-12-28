import { preview } from "vite";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("checks", { recursive: true });
const url = "http://127.0.0.1:4194/";
const s = await preview({
  preview: { host: "127.0.0.1", port: 4194, strictPort: true },
});
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const [device, width, height] of [
    ["desktop", 1440, 900],
    ["tablet", 768, 1024],
    ["mobile", 390, 844],
  ]) {
    const mobile = device === "mobile";
    const ctx = await b.newContext({
      viewport: { width, height },
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(8500);
    p.on("pageerror", (e) => errors.push(e.message));
    let submissions = 0,
      loaded = false;
    p.on("request", (r) => {
      if (r.url().includes("/assets/Collection-")) loaded = true;
    });
    await p.route("**/api/whisper", (r) => {
      if (r.request().postDataJSON().action === "submit") submissions++;
      return r.fulfill({ json: { messages: [], page: 1, pages: 1 } });
    });
    await p.goto(url);
    assert.equal(loaded, false);
    const card = p.locator(".journeyCard");
    const panel = p.locator(".journeyDialog");
    const shot = (label) =>
      p.screenshot({ path: "checks/task14-" + device + "-" + label + ".png" });
    await p.locator("#play").evaluate((n) => n.scrollIntoView());
    await card.locator("img").evaluate((n) => n.decode());
    assert.equal(loaded, false);
    assert.equal(
      await p.locator("#play canvas,#play input[type=range]").count(),
      0,
    );
    if (device === "desktop") {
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
        [640, 320],
        [1024, 768],
        [1280, 720],
        [1366, 768],
        [1536, 864],
        [1920, 1080],
        [2560, 1440],
        [1440, 900],
      ]) {
        await p.setViewportSize({ width: w, height: h });
        assert.ok(
          await card.evaluate((n) => {
            const r = n.getBoundingClientRect(),
              board = document.querySelector(".board").getBoundingClientRect();
            return (
              r.right <= innerWidth &&
              r.left >= 0 &&
              n.scrollWidth <= n.clientWidth + 1 &&
              document.documentElement.scrollWidth <= innerWidth &&
              (innerWidth > 760 ? r.left > board.right : r.top > board.bottom)
            );
          }),
          w + " dashboard",
        );
        await card.click();
        await panel.locator(".invitation").waitFor();
        assert.ok(
          await panel.evaluate(
            (n) =>
              n.scrollWidth <= n.clientWidth + 1 &&
              n.clientHeight === innerHeight &&
              getComputedStyle(document.documentElement).overflowY === "hidden",
          ),
          w + " showcase",
        );
        await panel.locator(".caseBar button").click();
        await panel.waitFor({ state: "detached" });
      }
    }
    await p.locator("#play").evaluate((n) => n.scrollIntoView());
    await p.mouse.move(1, 1);
    await p.waitForTimeout(400);
    await p.locator("#play").screenshot({
      path: "checks/task14-" + device + "-play.png",
      style: "nav,.backTop{visibility:hidden!important}",
    });
    await card.evaluate((n) => n.scrollIntoView({ block: "center" }));
    if (device === "desktop") {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await card.hover();
      await p.waitForTimeout(750);
      assert.ok(
        await card.evaluate(
          (n) =>
            getComputedStyle(n).opacity === "1" &&
            getComputedStyle(n.querySelector("img")).transform !== "none",
        ),
      );
      await shot("hover");
    }
    const y = await p.evaluate(() => scrollY);
    if (mobile) await card.tap();
    else await card.press("Enter");
    await panel.locator(".invitation").waitFor();
    await p.waitForTimeout(650);
    assert.equal(loaded, true);
    assert.equal(await panel.locator("h2").innerText(), "My Gaming Journey");
    assert.equal(await panel.locator("li,.collectionHeading span").count(), 0);
    await shot("collection");
    await panel.evaluate((n) => (n.scrollTop = n.scrollHeight));
    await p.waitForTimeout(300);
    await shot("invitation");
    assert.equal(await p.evaluate(() => scrollY), y);
    assert.equal((await panel.locator(".caseBar").boundingBox()).y, 0);
    if (device === "desktop") {
      const issues = (
        await new AxeBuilder({ page: p })
          .include(".journeyDialog")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations;
      assert.deepEqual(
        issues.map((v) => v.id),
        [],
      );
    }
    await p.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
    assert.ok(await card.evaluate((n) => n === document.activeElement));
    assert.equal(await p.evaluate(() => scrollY), y);
    await p.goForward();
    await panel.locator(".invitation").waitFor();
    await p.goBack();
    await panel.waitFor({ state: "detached" });
    await card.click();
    await panel.locator(".invitation a").click();
    await panel.waitFor({ state: "detached" });
    await p.locator(".sectionCurtain").waitFor({ state: "hidden" });
    await p.locator("#tree textarea").waitFor();
    await p.waitForTimeout(400);
    assert.equal(new URL(p.url()).hash, "#tree");
    assert.ok((await p.locator(".grove h2").boundingBox()).y >= 56);
    assert.equal(await p.locator("#tree textarea").inputValue(), "");
    assert.equal(submissions, 0);
    await shot("tree");
    await p.locator("#tree textarea").fill("Local navigation check");
    assert.equal(submissions, 0);
    console.log(device, "passed");
    await ctx.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  s.httpServer.close();
}
