import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4193, strictPort: true },
});
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
mkdirSync("checks", { recursive: true });
try {
  for (const [device, width, height] of [
    ["desktop", 1440, 900],
    ["tablet", 768, 1024],
    ["mobile", 390, 844],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    await p.route("**/api/whisper", (r) =>
      r.fulfill({ json: { messages: [], page: 1, pages: 1 } }),
    );
    await p.goto("http://127.0.0.1:4193/");
    const path = (label) => "checks/task10-" + device + "-" + label + ".png";
    const shot = (label) => p.screenshot({ path: path(label) });
    await p.waitForSelector(".intro", { state: "hidden" });
    await p.waitForTimeout(700);
    await shot("hero");
    for (const [label, id] of Object.entries({
      about: "#about",
      work: "#projects",
      research: "#research",
      skills: "#skills",
      experience: "#experience section:first-child",
      play: "#play",
      tree: "#tree",
      contact: "#contact",
    })) {
      const el = p.locator(id);
      await el.evaluate((n) => n.scrollIntoView());
      if (label === "play") await p.waitForSelector(".board");
      if (label === "tree") await p.waitForSelector(".grove");
      if (label === "research")
        await el.locator("img").evaluate((n) => n.decode());
      await p.waitForTimeout(200);
      const clip = await el.evaluate((n) => {
        const rect = n.getBoundingClientRect();
        return {
          x: 0,
          y: rect.top + scrollY,
          width: innerWidth,
          height: rect.height,
        };
      });
      await p.screenshot({
        fullPage: true,
        clip,
        path: path(label),
        style: "nav,.backTop,.skip{visibility:hidden!important}",
      });
    }
    const petals = p.locator(".canopy canvas").last();
    const pixels = () => petals.evaluate((el) => el.toDataURL());
    const still = await pixels();
    await shot("footer");
    assert.equal(still === (await pixels()), true);
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(300);
    await p.screenshot({ path: path("full"), fullPage: true });
    await p.locator("#contact").evaluate((n) => n.scrollIntoView());
    await p.waitForTimeout(200);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.waitForTimeout(1250);
    await shot("petals1");
    assert.notEqual(still === (await pixels()), true);
    await p.waitForTimeout(1650);
    await shot("petals2");
    if (device === "mobile") {
      const note = await p.locator("#tree .privacy").boundingBox();
      const menu = await p.locator(".menuBtn").boundingBox();
      assert.ok(note.y + note.height <= menu.y);
    }
    assert.equal(
      await p.locator("#contact h2").innerText(),
      "Let's work together.",
    );
    assert.equal(
      await p.getByText("Let's work together.", { exact: true }).count(),
      1,
    );
    const actions = p.locator("#research .actions a,#play .actions a");
    assert.equal(await actions.count(), 3);
    for (const link of await actions.all()) {
      if (device === "desktop") await link.hover();
      assert.deepEqual(
        await link.evaluate((a) => {
          const s = getComputedStyle(a);
          return [
            s.backgroundColor,
            s.color,
            s.borderRadius,
            s.textDecorationLine,
            s.opacity,
          ];
        }),
        ["rgb(243, 242, 237)", "rgb(16, 17, 18)", "50px", "none", "1"],
      );
    }
    const toggle = p.locator(".toolsToggle");
    const list = p.locator("#toolList");
    const orbit = p.locator(".orbit");
    await p.locator(".network button").nth(2).click();
    await p.waitForFunction(
      () => document.querySelectorAll(".wheel").length === 1,
    );
    assert.equal(await orbit.locator("line").count(), 5);
    assert.equal(await orbit.locator("span").count(), 5);
    await p.waitForTimeout(680);
    await shot("tools");
    await toggle.click();
    await p.waitForTimeout(460);
    assert.ok((await list.boundingBox()).height > 100);
    assert.equal(await list.locator("p").count(), 8);
    await toggle.click();
    await p.waitForTimeout(460);
    assert.equal((await list.boundingBox()).height, 0);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.locator(".network button").last().click();
    assert.equal(await orbit.locator(".wheel").count(), 1);
    assert.equal(await orbit.locator("a").getAttribute("href"), "#BLACKOUT");
    await toggle.click();
    assert.ok((await list.boundingBox()).height > 100);
    await toggle.click();
    assert.equal((await list.boundingBox()).height, 0);
    await p.emulateMedia({ reducedMotion: "no-preference" });

    await p
      .locator("#projects")
      .evaluate((n) => n.scrollIntoView({ behavior: "instant" }));
    await p.waitForTimeout(400);
    const paused = await pixels();
    await p.waitForTimeout(200);
    assert.equal(paused === (await pixels()), true);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.locator(".workList button").first().click();
    await p
      .locator(".caseDetails img")
      .first()
      .evaluate((n) => n.decode());
    await p.waitForTimeout(350);
    await shot("showcase");
    console.log(
      device,
      await p.evaluate(() =>
        [
          ".title p",
          "h1",
          "#about h2",
          ".workList button",
          "#caseTitle",
          ".email",
          "footer",
        ].map((sel) => getComputedStyle(document.querySelector(sel)).fontSize),
      ),
    );
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
