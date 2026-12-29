import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import sharp from "sharp";
mkdirSync("checks", { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4196, strictPort: true },
});
const browser = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: ["--hide-scrollbars"],
  args: ["--enable-unsafe-swiftshader"],
});
const url = "http://127.0.0.1:4196/";
const labels = {
  about: "About Me",
  projects: "Work",
  research: "Research",
  skills: "Tools",
  play: "The Fun Side",
  tree: "Whisper Tree",
  contact: "Contact",
};
const errors = [];
try {
  for (const [device, width, height] of [
    ["desktop", 1440, 900],
    ["tablet", 768, 1024],
    ["mobile", 390, 844],
    ["landscape", 640, 320],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 761,
      reducedMotion: device === "desktop" ? "no-preference" : "reduce",
    });
    p.setDefaultTimeout(6500);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/api/whisper", (r) =>
      r.fulfill({ json: { messages: [], page: 1, pages: 1 } }),
    );
    await p.goto(url + "#skills");
    await p.waitForSelector("#skills h2");
    await p.locator(".intro").waitFor({ state: "hidden" });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForFunction(
      () =>
        Math.abs(
          document.querySelector("#skills").getBoundingClientRect().top - 20,
        ) < 2,
    );
    assert.equal(
      await p.locator("#contact .wrap > h2").textContent(),
      "Let's work together.",
    );
    const shot = (label) =>
      p.screenshot({ path: "checks/task21-" + device + "-" + label + ".png" });
    const dialog = p.locator(".sectionCurtain");
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(320);
    await shot("header");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    // Freeze real Web Animations at repeatable instants for the three stills.
    await p.evaluate(() => {
      const original = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const animation = original.apply(this, args);
        if (window.freeze && this.closest(".sectionCurtain")) {
          animation.pause();
          animation.currentTime =
            animation.effect.getTiming().duration *
            (this.tagName === "P" ? 0.5 : 0.45);
          window.phase = animation;
        }
        return animation;
      };
    });
    const metrics = () =>
      p.evaluate(() => [
        document.body.getBoundingClientRect().width,
        document.querySelector("#about").getBoundingClientRect().width,
        document.querySelector("nav").getBoundingClientRect().width,
        document.querySelector(".canopy canvas").getBoundingClientRect().width,
        visualViewport.scale,
      ]);
    const baseline = await metrics();
    for (const id of Object.keys(labels)) {
      const menu = width < 980 || id !== "about";
      if (menu) {
        await p
          .locator("#about")
          .evaluate((n) => n.scrollIntoView({ behavior: "instant" }));
        await p.locator(".menuBtn").click();
        await p.waitForTimeout(800);
        assert.deepEqual(await metrics(), baseline);
        if (id === "research") await shot("menu");
      }
      const capture = ["projects", "research", "play", "tree"].includes(id);
      const before = await p.evaluate((f) => {
        window.freeze = f;
        window.phase = null;
        return scrollY;
      }, capture);
      const link = p.locator(
        (menu ? ".menu" : "nav") + ' a[href="#' + id + '"]',
      );
      if (width < 761) await link.tap();
      else await link.click();
      await dialog.waitFor();
      assert.equal(
        await dialog.locator("p").textContent(),
        id === "about" ? "About" : labels[id],
      );
      assert.ok(
        await dialog
          .locator("p")
          .evaluate(
            (n) => parseFloat(getComputedStyle(n, "::before").width) > 0,
          ),
      );
      if (capture) {
        for (const stage of ["entry", "covered", "exit"]) {
          await p.waitForFunction(() => window.phase?.playState === "paused");
          assert.equal(await dialog.count(), 1);
          assert.deepEqual(await metrics(), baseline);

          if (stage === "entry") {
            assert.equal(await p.evaluate(() => scrollY), before);
            await p.evaluate(() =>
              document.querySelector('nav a[href="#contact"]').click(),
            );
          } else assert.equal(new URL(p.url()).hash, "#" + id);
          if (stage === "covered") {
            const hold = await p.evaluate(() => {
              const effect = window.phase.effect;
              const frames = effect
                .getKeyframes()
                .filter((f) => f.opacity === "1");
              return Math.round(
                (frames[1].computedOffset - frames[0].computedOffset) *
                  effect.getTiming().duration,
              );
            });
            assert.equal(hold, 800);
            const box = await dialog.locator("p").boundingBox();
            assert.ok(
              Math.abs(box.x + box.width / 2 - width / 2) < 2 &&
                Math.abs(box.y + box.height / 2 - height / 2) < 2,
            );
          }
          if (id === "projects" || stage === "covered") {
            const png = await shot(id + "-" + stage);
            if (stage === "covered") {
              const { data, info } = await sharp(png)
                .removeAlpha()
                .raw()
                .toBuffer({ resolveWithObject: true });
              for (const offset of [
                0,
                (info.width - 1) * 3,
                data.length - 3,
                data.length - info.width * 3,
              ])
                assert.deepEqual(
                  [...data.slice(offset, offset + 3)],
                  [20, 19, 18],
                );
            }
          }
          await p.evaluate(() => window.phase.finish());
        }
      }
      await dialog.waitFor({ state: "hidden" });
      await p.waitForTimeout(350);
      assert.equal(new URL(p.url()).hash, "#" + id);
      assert.equal(await p.evaluate(() => document.activeElement.id), id);
      assert.equal(
        await p
          .locator("#" + id + " h2")
          .first()
          .textContent(),
        {
          tree: "The Whisper Tree",
          projects: "Selected Work",
          contact: "Let's work together.",
        }[id] ?? labels[id],
      );
      assert.deepEqual(await metrics(), baseline);
      const bounds = await p
        .locator("#" + id + " h2")
        .first()
        .boundingBox();
      assert.ok(
        bounds.y >= 56 && bounds.y < height,
        device + " " + id + " " + bounds.y,
      );
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            !document.querySelector("dialog[open]") &&
            getComputedStyle(document.documentElement).overflowY !== "hidden",
        ),
      );
      await shot(id);
    }
    // Wait for native history scrolling to settle before reversing direction.
    await p.evaluate(() => {
      window.backSettled = false;
      document.addEventListener(
        "scrollend",
        () => {
          window.backSettled = true;
        },
        { once: true },
      );
    });
    await p.goBack();
    await p.waitForFunction(
      () =>
        Math.abs(document.querySelector("#tree").getBoundingClientRect().top) <
        2,
    );
    assert.equal(new URL(p.url()).hash, "#tree");
    await p.waitForFunction(() => window.backSettled);
    await p.goForward();
    await p.waitForFunction(
      () =>
        document.querySelector("#contact h2").getBoundingClientRect().top <
        innerHeight,
    );
    assert.equal(new URL(p.url()).hash, "#contact");
    await p.evaluate(() => {
      window.freeze = false;
    });
    const arrow = p.locator(".backTop");
    if (width < 761) await arrow.tap();
    else await arrow.click();
    await dialog.waitFor();
    assert.equal(
      await dialog.locator("p").textContent(),
      "Back to the Beginning",
    );
    await p.waitForFunction(
      () =>
        getComputedStyle(document.querySelector(".sectionCurtain p"))
          .opacity === "1",
    );
    await shot("beginning");
    await dialog.waitFor({ state: "hidden" });
    assert.deepEqual(
      await p.evaluate(() => [
        scrollY,
        document.activeElement.id,
        document.querySelectorAll(".intro").length,
      ]),
      [0, "top", 0],
    );
    if (device === "desktop") {
      await p.locator('nav [href="#projects"]').press("Enter");
      await p.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.locator('nav [href="#about"]').click();
      assert.equal(await dialog.isVisible(), false);
      assert.equal(new URL(p.url()).hash, "#about");
    }
    console.log(device, "navigation passed");
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
