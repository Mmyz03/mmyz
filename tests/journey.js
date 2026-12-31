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
    const covers = new Set();
    let regionsLoaded = false;
    p.on("request", (r) => {
      if (r.url().includes("/games/")) covers.add(r.url());
      if (r.url().includes("/assets/Regions-")) regionsLoaded = true;
    });
    let submissions = 0,
      loaded = false;
    p.on("request", (r) => {
      if (r.url().includes("/assets/Collection-")) loaded = true;
    });
    await p.route("**/api/whisper", (r) => {
      if (r.request().postDataJSON().action === "submit") submissions++;
      return r.fulfill({ json: { messages: [], page: 1, pages: 1 } });
    });
    await p.addInitScript(() => {
      window.gameFades = [];
      document.addEventListener("transitionrun", (e) => {
        if (e.propertyName === "opacity" && e.target.matches(".gameLayer"))
          window.gameFades.push([
            e.target.classList.contains("regions") ? "regions" : "detail",
            e.target.classList.contains("leaving") ? "exit" : "enter",
            e.pseudoElement,
          ]);
      });
      Object.defineProperty(navigator, "clipboard", {
        value: {
          async writeText(value) {
            if (window.denyCopy) throw new Error("Denied");
            window.copied = value;
          },
        },
      });
    });
    await p.goto(url);
    assert.equal(covers.size, 0);
    assert.equal(regionsLoaded, false);
    assert.equal(loaded, false);
    const card = p.locator(".journeyCard");
    const panel = p.locator(".journeyDialog");
    const shot = (label) =>
      p.screenshot({ path: "checks/task22-" + device + "-" + label + ".png" });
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
        const checkWidth = async (selector) =>
          assert.ok(
            await p
              .locator(selector)
              .evaluate((n) => n.scrollWidth <= n.clientWidth + 1),
            w + " " + selector,
          );
        const choices = p.locator(".gameChoice");
        await choices.nth(3).click();
        await checkWidth(".detail");
        await checkWidth(".gamingProfile");
        await p.locator(".detail .caseBar button").click();
        await p.locator(".detail").waitFor({ state: "detached" });
        await choices.nth(4).click();
        await checkWidth(".regions");
        await p.locator(".regions .gameChoice").last().click();
        await checkWidth(".detail");
        await p.locator(".detail button").click();
        await p.locator(".detail").waitFor({ state: "detached" });
        await p.locator(".regions .caseBar button").click();
        await p.locator(".regions").waitFor({ state: "detached" });
        await panel.locator(".caseBar button").click();
        await panel.waitFor({ state: "detached" });
      }
    }
    await p.locator("#play").evaluate((n) => n.scrollIntoView());
    await p.mouse.move(1, 1);
    await p.waitForTimeout(400);
    await p.locator("#play").screenshot({
      path: "checks/task22-" + device + "-play.png",
      style: "nav,.backTop{visibility:hidden!important}",
    });
    await card.evaluate((n) => n.scrollIntoView({ block: "center" }));
    await shot("dashboard");
    assert.equal(await card.locator(".lit").count(), 0);
    if (device === "desktop") {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await card.hover();
      await p.waitForTimeout(750);
      assert.ok(
        await card.evaluate(
          (n) =>
            getComputedStyle(n).opacity === "1" &&
            getComputedStyle(n.querySelector("img")).transform === "none" &&
            n.querySelector(".setupScene.lit") !== null,
        ),
      );
      await shot("hover");
      await card.hover({ position: { x: 25, y: 35 } });
      assert.ok(
        await card
          .locator(".setupScene")
          .evaluate((n) => parseFloat(n.style.getPropertyValue("--dx")) < 0),
      );
    }
    if (mobile) await p.emulateMedia({ reducedMotion: "no-preference" });
    const y = await p.evaluate(() => scrollY);
    if (mobile) await card.tap();
    else await card.press("Enter");
    await panel.locator(".invitation").waitFor();
    await p.waitForTimeout(650);
    assert.equal(loaded, true);
    assert.equal(await card.locator(".lit").count(), 0);
    await shot("banner");
    assert.equal(
      await panel.locator("h2").innerText(),
      "Beyond Code & Reality",
    );
    const expected = [
      "Genshin Impact",
      "VALORANT",
      "Clash of Clans",
      "Battlegrounds Mobile India (BGMI)",
      "Pokémon",
      "Red Dead Redemption 2",
      "Sekiro: Shadows Die Twice",
      "Elden Ring",
      "Elden Ring Nightreign",
      "Grand Theft Auto V",
      "Detroit: Become Human",
      "The Last of Us Part I",
      "The Last of Us Part II",
      "Ghost of Tsushima",
      "Uncharted 4: A Thief's End",
      "Uncharted: The Lost Legacy",
      "Dishonored",
      "Dishonored 2",
      "Dishonored: Death of the Outsider",
      "Tomb Raider (2013)",
      "Rise of the Tomb Raider",
      "Shadow of the Tomb Raider",
      "The Forest",
      "Sons of the Forest",
      "Raft",
      "Bully",
      "Getting Over It with Bennett Foddy",
      "Pokémon FireRed Version",
      "Pokémon LeafGreen Version",
      "Pokémon HeartGold Version",
      "Pokémon SoulSilver Version",
      "Pokémon Emerald Version",
      "Pokémon Ruby Version",
      "Pokémon Omega Ruby",
      "Pokémon Alpha Sapphire",
      "Pokémon Diamond Version",
      "Pokémon Pearl Version",
      "Pokémon Brilliant Diamond",
      "Pokémon Shining Pearl",
      "Pokémon Black Version",
      "Pokémon White Version",
      "Pokémon Black Version 2",
      "Pokémon White Version 2",
      "Pokémon X",
      "Pokémon Y",
      "Pokémon Sun",
      "Pokémon Moon",
      "Pokémon Ultra Sun",
      "Pokémon Ultra Moon",
      "Pokémon Sword",
      "Pokémon Shield",
      "Pokémon Violet",
      "Pokémon Scarlet",
    ];
    const main = p.locator(".journeyBody > .shelf .gameChoice");
    const regional = p.locator(".regions .gameChoice");
    const detail = p.locator(".detail");
    assert.deepEqual(
      await main.locator(".gameTitle").allTextContents(),
      expected.slice(0, 27),
    );
    assert.deepEqual(
      await panel.locator(".collectionHeading > span").allTextContents(),
      ["4 games", "1 collection", "22 games"],
    );
    if (device !== "desktop") assert.equal(regionsLoaded, false);
    const center = async (item) => {
      await item.evaluate((n) =>
        n.scrollIntoView({ block: "center", behavior: "instant" }),
      );
      await p.waitForTimeout(100);
    };
    const audit = async (selector) => {
      if (device === "desktop")
        assert.deepEqual(
          (
            await new AxeBuilder({ page: p })
              .include(selector)
              .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
              .analyze()
          ).violations.map((v) => v.id),
          [],
        );
    };
    const dimensions = (item) =>
      item.evaluate((el) => [
        el.closest("dialog").clientWidth,
        // Translated corners differ by float noise below Chrome's 1/64px layout unit.
        Math.round(el.getBoundingClientRect().width * 64) / 64,
        visualViewport.scale,
      ]);
    const inspect = async (item, title, container, label) => {
      const initial = await dimensions(item);
      await center(item);
      const src = await item
        .locator("img")
        .evaluateAll((ns) => ns.map((n) => n.src));
      // Click the already centered card without locator auto-scrolling a moving target.
      const box = await item.boundingBox();
      const x = box.x + box.width * 0.35,
        y = box.y + box.height / 2;
      const top = await container.evaluate((n) => n.scrollTop);
      if (mobile) await p.touchscreen.tap(x, y);
      else {
        await p.mouse.move(x, y);
        if (device === "desktop")
          assert.ok(
            await item.evaluate((el) => parseFloat(el.style.translate) < 0),
            title,
          );
        await p.mouse.click(x, y);
      }
      await detail.waitFor();
      // The phone press intentionally compresses the cover before release.
      if (mobile)
        await p.waitForFunction(
          (el) => getComputedStyle(el).scale === "none",
          await item.elementHandle(),
          { timeout: 1200 },
        );
      assert.deepEqual(await dimensions(item), initial);
      assert.deepEqual(
        await detail.locator("img").evaluateAll((ns) =>
          Promise.all(
            ns.map(async (n) => {
              await n.decode();
              return n.src;
            }),
          ),
        ),
        src,
        title,
      );
      assert.equal(await detail.locator("h2").innerText(), title);
      assert.doesNotMatch(
        (await detail.locator(".detailBody small").allTextContents()).join(" "),
        /\b(?:19|20)\d{2}\b|Currently Playing|Completed|Personal Favourite/,
      );
      if (label) {
        await p.waitForTimeout(450);
        await shot(label);
        await audit(".detail");
      }
      if (label === "valorant")
        assert.match(await detail.innerText(), /Riot Games does not endorse/);
      if (label === "clans")
        assert.match(
          await detail.innerText(),
          /Supercell.s Fan Content Policy/,
        );
      if (label === "red")
        assert.match(await detail.innerText(), /Take-Two Interactive/);
      if (label === "bgmi") {
        assert.equal(
          await detail.locator(".rank").textContent(),
          "Season 14 Conqueror Achieved in PUBG Mobile.",
        );
      }
      if (label === "remark")
        assert.equal(
          await detail.locator(".gameRemark").innerText(),
          "My most hated game, but somehow, I made it through.",
        );
      const profiles = {
        genshin: ["Name", "Muzansama", "UID", "840242766", "Server", "Asia"],
        valorant: ["Name", "Muzansama", "Riot ID", "Muzansama#911"],
        clans: ["Name", "MMYZ", "Player Tag", "#9YJY2PLLP"],
        bgmi: ["Name", "Mmyzzi", "Player ID", "5163558516"],
      };
      if (profiles[label]) {
        assert.deepEqual(
          await detail.locator("dt,dd").allTextContents(),
          profiles[label],
        );
        const copy = detail.getByRole("button", {
          name: "Copy " + profiles[label][2],
        });
        if (mobile) await copy.tap();
        else await copy.click();
        await detail.getByText("Copied!", { exact: true }).waitFor();
        assert.equal(await p.evaluate(() => window.copied), profiles[label][3]);
        if (label === "bgmi") {
          await p.evaluate(() => {
            navigator.clipboard.writeText = undefined;
            document.execCommand = (command) => {
              if (command !== "copy") return false;
              window.legacyCopy = window.getSelection().toString();
              return true;
            };
          });
          await copy.click();
          assert.equal(
            await p.evaluate(() => window.legacyCopy),
            profiles[label][3],
          );
          await p.evaluate(() => (document.execCommand = () => false));
          await copy.click();
          await detail
            .getByText("Select the ID to copy it manually.")
            .waitFor();
        }
      }
      if (title === "Pokémon FireRed Version") {
        await p.goBack();
        await detail.waitFor({ state: "detached" });
        await p.goForward();
        await detail.waitFor();
      }
      await p.keyboard.press("Escape");
      await detail.waitFor({ state: "detached" });
      assert.equal(await container.evaluate((n) => n.scrollTop), top);
      assert.ok(
        await item.evaluate((n) => n === document.activeElement),
        title,
      );
    };
    const artIds = [
      "genshin",
      "valorant",
      "clans",
      "bgmi",
      "pokemon",
      "reddeadredemption2",
      "sekiro",
      "elden-ring",
      "nightreign",
      "V",
      "detroit",
      "last-of-us-i",
      "last-of-us-ii",
      "tsushima",
      "uncharted-4",
      "lost-legacy",
      "dishonored",
      "dishonored-2",
      "outsider",
      "tomb-raider",
      "rise",
      "shadow",
      "forest",
      "sons",
      "raft",
      "bully",
      "getting-over-it",
      "firered",
      "leafgreen",
      "heartgold",
      "soulsilver",
      "emerald",
      "ruby",
      "omega-ruby",
      "alpha-sapphire",
      "diamond",
      "pearl",
      "bdsp",
      "bdsp",
      "black",
      "white",
      "black-2",
      "white-2",
      "x",
      "y",
      "sun",
      "moon",
      "ultra-sun",
      "ultra-moon",
      "sword",
      "shield",
      "violet",
      "scarlet",
    ];
    const checkImages = async (items, start) => {
      const actual = await items.evaluateAll((ns) =>
        ns.map((n) => n.querySelector("img")?.getAttribute("src") ?? null),
      );
      assert.deepEqual(
        actual,
        artIds
          .slice(start, start + actual.length)
          .map((id) => (id ? "/games/" + id + ".webp" : null)),
      );
    };
    assert.deepEqual(
      await panel.locator(".collectionHeading h3").allTextContents(),
      ["Current Rotation", "Where It All Began", "Past Adventures"],
    );
    assert.equal(
      await main
        .filter({ hasText: /Currently Playing|Completed|Personal Favourite/ })
        .count(),
      0,
    );
    assert.match(
      await main.nth(4).innerText(),
      /A journey that began in my childhood and never truly ended\./,
    );
    assert.match(
      await panel.locator(".invitation").innerText(),
      /Current Rotation/,
    );
    assert.equal(await panel.locator("details").count(), 0);
    const closing = panel.locator(".shelf + .adventureClosing");
    assert.equal((await closing.innerText()).trim(), "To be continued\u2026");
    assert.equal(
      await closing.evaluate((el) => getComputedStyle(el).opacity),
      device === "tablet" ? "1" : "0",
    );
    await checkImages(main, 0);
    if (device !== "desktop") assert.ok(covers.size < 27);
    await center(main.nth(1));
    await shot("playing");
    for (let i = 5; i < 27; i += device === "desktop" ? 3 : 2) {
      await center(main.nth(i));
      await shot("row" + i);
    }
    for (const [i, label] of [
      [5, "completed"],
      [7, "elden"],
      [11, "last"],
      [4, "special"],
    ]) {
      await center(main.nth(i));
      await shot(label);
    }
    for (let i = 0; i < 27; i++) {
      if (i === 4) continue;
      if (device === "desktop" || i <= 5 || i === 26)
        await inspect(
          main.nth(i),
          expected[i],
          panel,
          ["genshin", "valorant", "clans", "bgmi", null, "red"][i] ??
            (i === 26 ? "remark" : null),
        );
    }
    await center(main.nth(4));
    const mainY = await panel.evaluate((n) => n.scrollTop);
    const folderSize = await dimensions(main.nth(4));
    await main.nth(4).press("Enter");
    const regions = p.locator(".regions");
    await regions.waitFor();
    assert.deepEqual(await dimensions(main.nth(4)), folderSize);
    await p.waitForTimeout(450);
    assert.ok(regionsLoaded);
    await checkImages(regional, 27);
    await shot("intro");
    await audit(".regions");
    assert.deepEqual(
      await regional.locator(".gameTitle").allTextContents(),
      expected.slice(27),
    );
    assert.ok(!(await regions.innerText()).includes("Completed"));
    const names = [
      "Kanto",
      "Johto",
      "Hoenn",
      "Sinnoh",
      "Unova",
      "Kalos",
      "Alola",
      "Galar",
      "Paldea",
    ];
    for (const [i, name] of names.entries()) {
      const shelf = regions.locator(".shelf").nth(i);
      assert.equal(await shelf.locator("h3").textContent(), name);
      await center(shelf);
      await shelf
        .locator("img")
        .evaluateAll((ns) => Promise.all(ns.map((n) => n.decode())));
      await shot(name);
    }
    for (let i = 0; i < 26; i++)
      if (device === "desktop" || !i)
        await inspect(
          regional.nth(i),
          expected[i + 27],
          regions,
          i === 0 ? "edition" : null,
        );
    await p.keyboard.press("Escape");
    await regions.waitFor({ state: "detached" });
    assert.equal(await panel.evaluate((n) => n.scrollTop), mainY);
    assert.ok(await main.nth(4).evaluate((n) => n === document.activeElement));
    await panel
      .locator(".gameArt img")
      .evaluateAll((nodes) => Promise.all(nodes.map((n) => n.decode())));
    const fades = await p.evaluate(() => window.gameFades);
    if (device === "tablet") assert.deepEqual(fades, []);
    else
      for (const layer of ["regions", "detail"])
        for (const phase of ["enter", "exit"])
          for (const pseudo of ["", "::backdrop"])
            assert.ok(
              fades.some(
                ([name, step, part]) =>
                  name === layer && step === phase && part === pseudo,
              ),
              [device, layer, phase, pseudo].join(" "),
            );
    assert.equal(covers.size, 52);
    await panel.evaluate((n) => (n.scrollTop = 0));
    await shot("collection");
    await panel.evaluate((n) => (n.scrollTop = n.scrollHeight));
    await p.waitForTimeout(300);
    assert.deepEqual(await panel.locator(".invitation h3").allTextContents(), [
      "Hop on, let's play together.",
      "Have a game in mind?",
    ]);
    await panel.locator(".adventureClosing.revealed").waitFor();
    assert.equal(
      await closing.evaluate((el) => getComputedStyle(el).opacity),
      "1",
    );
    await shot("invitation");
    assert.equal(await panel.locator(".setupScene.lit").count(), 0);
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
