import { preview } from "vite";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const names = [
  "I-HEART",
  "Maison Aura",
  "BLACKOUT",
  "HisabKitab",
  "LORE",
  "FixIt",
  "Smart Attendance",
  "Restaurant Management",
];
const repos = [
  "Mmyz03/I-HEART",
  "Mmyz03/premium-ecommerce-demo",
  "ABUBAK3R-K/Blackout",
  "M-shahzan/HisabKitab",
  "Mmyz03/LORE",
  "Mmyz03/fixitt",
  "ismailqamri/smartattendance_facerecognition",
  "M-shahzan/Restraunt-management-system",
];
const replacements = {
  BLACKOUT: ["blackout-corridor"],
  HisabKitab: ["billing", "hisabkitab-waveform"],
  "Smart Attendance": ["attendance-recognition"],
  "Restaurant Management": ["restaurant-pos"],
};
const live = {
  0: "https://iheart.onrender.com/",
  1: "https://storecraft-fawn.vercel.app/",
  4: "https://lore-lac.vercel.app/",
};
const server = await preview({
  preview: { host: "127.0.0.1", port: 4192, strictPort: true },
});
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
mkdirSync("checks", { recursive: true });
try {
  for (const mobile of [false, true]) {
    const ctx = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      reducedMotion: "reduce",
      hasTouch: mobile,
      isMobile: mobile,
    });
    await ctx.route("**/api/whisper", (r) =>
      r.fulfill({ json: { messages: [], page: 1, pages: 1 } }),
    );
    const p = await ctx.newPage();
    p.setDefaultTimeout(6500);
    p.on("pageerror", (err) => errors.push(err.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.goto("http://127.0.0.1:4192/");
    await p.evaluate(() => document.fonts.ready);
    const buttons = p.locator(".workList button"),
      dialog = p.locator(".showcase"),
      close = dialog.getByRole("button", { name: /Close/ });
    if (mobile) {
      await p.locator(".menuBtn").tap();
      await p.locator('.menu a[href="#projects"]').tap();
    } else await p.locator('nav a[href="#projects"]').click();
    await p.waitForFunction(() => location.hash === "#projects");
    assert.equal(
      await p.locator("#workHeading").textContent(),
      "Selected Work",
    );
    assert.deepEqual(await buttons.allTextContents(), names);
    const backgrounds = await p
      .locator(".paper, #tree")
      .evaluateAll((nodes) =>
        nodes.map((n) => getComputedStyle(n).backgroundImage),
      );
    assert.equal(backgrounds.length, 3);
    assert.match(backgrounds[0], /radial-gradient/);
    assert.equal(new Set(backgrounds).size, 1);
    assert.equal(
      await p
        .locator("#projects img,#projects p,#projects a,.caseDetails")
        .count(),
      0,
    );
    const sizes = mobile
      ? [[390, 844]]
      : [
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
        ];
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() =>
        document.getElementById("projects").scrollIntoView(),
      );
      const ok = await buttons.evaluateAll((list) =>
        list.every((button, i) => {
          const b = button.getBoundingClientRect(),
            row = button.parentElement.getBoundingClientRect();
          return (
            b.height >= 44 &&
            b.left >= 0 &&
            b.right <= innerWidth &&
            button.scrollWidth <= button.clientWidth + 1 &&
            Math.abs(i % 2 ? row.right - b.right : row.left - b.left) < 1
          );
        }),
      );
      assert.ok(ok, "zigzag " + width);
      if ([1440, 768, 390].includes(width) && mobile === (width === 390))
        await p.locator(".paper:has(#projects)").screenshot({
          path: "checks/task09-list-" + width + ".png",
          style: "nav,.backTop{visibility:hidden!important}",
        });
      const last = buttons.last();
      await last.click();
      await dialog.locator(".chapter").first().waitFor();
      assert.ok(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        "dialog " + width,
      );
      await close.click();
      await dialog.waitFor({ state: "hidden" });
    }
    for (let i = 0; i < 8; i++) {
      const button = buttons.nth(i);
      await button.evaluate((el) => el.scrollIntoView({ block: "center" }));
      const y = await p.evaluate(() => scrollY);
      if (mobile) await button.tap();
      else if (i === 0) await button.press("Enter");
      else await button.click();
      await dialog.locator(".chapter").first().waitFor();
      assert.equal(await p.locator("#caseTitle").textContent(), names[i]);
      assert.equal(await p.locator("dialog[open]").count(), 1);
      assert.ok(await p.locator(".backTop").isHidden());
      assert.ok(
        await dialog.evaluate(
          (el) =>
            el.scrollTop === 0 &&
            el.scrollHeight > innerHeight &&
            el.clientHeight === innerHeight &&
            el.scrollWidth <= el.clientWidth + 1,
        ),
      );
      assert.equal((await dialog.locator("dt").count()) >= 5, true);
      assert.ok((await dialog.locator("figure").count()) > 0);
      const links = await dialog
        .locator(".actions a")
        .evaluateAll((list) => list.map((a) => a.href));
      assert.deepEqual(links, [
        "https://github.com/" + repos[i],
        ...(live[i] ? [live[i]] : []),
      ]);
      assert.equal(
        await dialog.locator(".actions a.pill").count(),
        links.length,
      );
      for (const a of await dialog.locator("a").all()) {
        assert.deepEqual(
          await a.evaluate((n) => {
            const css = getComputedStyle(n);
            return [css.borderBottomWidth, css.textDecorationLine];
          }),
          ["0px", "none"],
        );
        assert.equal(await a.getAttribute("target"), "_blank");
        assert.equal(await a.getAttribute("rel"), "noopener noreferrer");
      }
      await dialog.evaluate((el) =>
        Promise.all(
          [...el.querySelectorAll("img")].map((img) => {
            img.loading = "eager";
            return img.decode();
          }),
        ),
      );
      await p.mouse.move(1, 1);
      if (mobile) await p.waitForTimeout(340);
      if (!mobile || i === 0 || i === 7)
        await p.screenshot({
          path:
            "checks/task09-" +
            (mobile ? "mobile-" : "") +
            "project-" +
            (i + 1) +
            ".png",
        });
      assert.equal(await dialog.locator("figure a,figure button").count(), 0);
      assert.equal(
        await dialog
          .getByRole("heading", { name: /my role|contributions/i })
          .count(),
        0,
      );
      for (const img of await dialog.locator("figure img").all()) {
        if (!mobile) await img.hover();
        assert.ok(
          await img.evaluate((el) => {
            for (let n = el; n; n = n.parentElement) {
              const style = getComputedStyle(n);
              if (style.opacity !== "1" || style.filter !== "none")
                return false;
            }
            // srcset density correction rounds natural dimensions to integer CSS pixels.
            const rect = el.getBoundingClientRect();
            const ratio =
              Number(el.getAttribute("height")) /
              Number(el.getAttribute("width"));
            return (
              getComputedStyle(el).cursor === "default" &&
              getComputedStyle(el).transform === "none" &&
              Math.abs(rect.height - rect.width * ratio) < 0.1 &&
              el.naturalWidth > 0
            );
          }),
          names[i],
        );
      }
      const expected = replacements[names[i]];
      if (expected) {
        assert.deepEqual(
          await dialog
            .locator("figure img")
            .evaluateAll((imgs) => imgs.map((img) => img.getAttribute("src"))),
          expected.map((name) => "/" + name + ".webp"),
        );
        const figure = dialog.locator("figure").last();
        assert.match(
          await figure.locator("figcaption").textContent(),
          /Illustration|Concept artwork|reference image/,
        );
        await figure.evaluate((el) => el.scrollIntoView({ block: "center" }));
        await p.screenshot({
          path:
            "checks/task30-" +
            (mobile ? "mobile-" : "desktop-") +
            expected.at(-1) +
            ".png",
        });
      }
      if (i === 0 || i === 2) {
        await p.keyboard.press("Control+Shift+m");
        assert.equal(await p.locator(".treeDialog").count(), 0);
        const issues = (
          await new AxeBuilder({ page: p })
            .include(".showcase")
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze()
        ).violations;
        assert.deepEqual(
          issues.map((x) => x.id),
          [],
        );
      }
      await dialog.evaluate((el) => (el.scrollTop = el.scrollHeight));
      assert.equal(await p.evaluate(() => scrollY), y);
      assert.ok((await close.boundingBox()).y >= 0);
      if (i === 0)
        await p.screenshot({
          path: "checks/task09-" + (mobile ? "mobile-" : "") + "details.png",
        });
      if (i % 3 === 0) await p.keyboard.press("Escape");
      else if (i % 3 === 1) await p.goBack();
      else if (mobile) await close.tap();
      else await close.click();
      await dialog.waitFor({ state: "hidden" });
      await p.waitForTimeout(50);
      assert.equal(await p.evaluate(() => scrollY), y, "position " + i);
      assert.equal(
        await button.evaluate((el) => el === document.activeElement),
        true,
        "focus " + i,
      );
      assert.equal(await p.locator(".intro").count(), 0);
      if (i === 1) {
        await p.goForward();
        await dialog.waitFor();
        assert.equal(await p.locator("#caseTitle").textContent(), names[i]);
        await close.click();
        await dialog.waitFor({ state: "hidden" });
      }
    }
    if (!mobile) {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await buttons
        .first()
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      await p.waitForTimeout(950);
      const y = await p.evaluate(() => scrollY);
      await buttons.first().click();
      await dialog.waitFor();
      await p.waitForTimeout(110);
      await p.screenshot({ path: "checks/task09-opening.png" });
      await p.waitForTimeout(1100);
      await p.mouse.move(600, 600);
      await p.mouse.wheel(0, 650);
      await p.waitForFunction(
        () => document.querySelector(".showcase").scrollTop > 300,
      );
      assert.equal(await p.evaluate(() => scrollY), y);
      await close.click();
      await p.waitForTimeout(200);
      await p.screenshot({ path: "checks/task09-closing.png" });
      await dialog.waitFor({ state: "hidden" });
      assert.equal(await p.evaluate(() => scrollY), y);
    }
    console.log(mobile ? "Touch" : "Desktop", "all 8 showcases passed");
    await ctx.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
