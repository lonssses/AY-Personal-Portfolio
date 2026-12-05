"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { localUrl, startBrowser } = require("./browser-tools.cjs");

const site = localUrl(process.argv[2]);
const project = path.resolve(__dirname, "..");
const mobile = { width: 390, height: 844 };
const desktop = { width: 1440, height: 900 };
const picker = "#language-picker";
const nav = "#site-nav";
const menu = "#menu-toggle";
const contentRoute = url => url.origin === site.origin && url.pathname === "/content.js";
let browser;
let passed = 0;
let failed = 0;

async function open(options = {}, setup = async () => {}) {
  const context = await browser.newContext({ viewport: desktop, reducedMotion: "reduce", ...options });
  await context.route("**/*", route => {
    const target = new URL(route.request().url());
    return ["https:", "http:"].includes(target.protocol) && target.origin !== site.origin
      ? route.abort()
      : route.continue();
  });
  try {
    await setup(context);
    const page = await context.newPage();
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    assert.equal((await page.goto(site.href)).status(), 200);
    return { context, page, errors };
  } catch (error) {
    await context.close();
    throw error;
  }
}

async function example(id, title, action) {
  try {
    const evidence = await action();
    console.log(id + " PASS | " + title + " | " + evidence);
    passed++;
  } catch (error) {
    console.log(id + " FAIL | " + title + " | " + error.message.replace(/\s+/g, " "));
    failed++;
  }
}

async function contrast() {
  const { context, page } = await open();
  try {
    const values = await page.evaluate(() => {
      const samples = {
        Name: ".hero h1",
        Intro: ".hero-intro",
        "Study label": ".hero-major",
        "Primary action": ".button-primary",
        "Second action": ".button-secondary",
        Navigation: "#site-nav a",
        "Language picker": "#language-picker",
        "Education heading": "#education h2",
        Subject: "#subjects li",
        "Project description": ".project-copy p",
        "GitHub label": ".project-github",
        "Career text": "#work .timeline p",
        Award: ".awards strong",
        Privacy: ".privacy-copy p",
        Footer: ".site-footer a",
      };
      function rgb(color) {
        return color.match(/[\d.]+/g).map(Number);
      }
      function luminance(color) {
        const [red, green, blue] = color.slice(0, 3).map(channel => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      }
      return Object.entries(samples).map(([name, selector]) => {
        const element = document.querySelector(selector);
        let node = element;
        let background;
        while (node) {
          const candidate = rgb(getComputedStyle(node).backgroundColor);
          if (candidate.length === 3 || candidate[3] === 1) {
            background = candidate;
            break;
          }
          node = node.parentElement;
        }
        if (!background) throw new Error("No opaque background for " + name);
        const a = luminance(rgb(getComputedStyle(element).color));
        const b = luminance(background);
        return { name, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
      });
    });
    const lowest = values.reduce((a, b) => a.ratio < b.ratio ? a : b);
    assert.ok(lowest.ratio >= 4.5, JSON.stringify(values));
    return values.length + " pairs, lowest " + lowest.ratio.toFixed(2) + ":1 (" + lowest.name + ")";
  } finally {
    await context.close();
  }
}

async function missingContent() {
  let status;
  const { context, page, errors } = await open({ viewport: mobile }, async ctx => {
    await ctx.route(contentRoute, route => {
      status = 503;
      return route.fulfill({ status, contentType: "application/javascript", body: "" });
    });
  });
  try {
    assert.equal(status, 503);
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.equal(await page.locator("h1").textContent(), "Alkhan Yerdaulet");
    assert.ok(!(await page.locator(picker).isVisible()));
    await page.locator(menu).click();
    await page.locator(nav + ' a[href="#education"]').click();
    await page.waitForURL("**/#education");
    assert.deepEqual(errors, []);
    return "content.js returned test HTTP 503; English, menu and Education link worked; 0 uncaught errors";
  } finally {
    await context.close();
  }
}

async function checkTranslationFallback(change) {
  const script = fs.readFileSync(path.join(project, "content.js"), "utf8");
  const { context, page, errors } = await open({ viewport: mobile }, async ctx => {
    await ctx.addInitScript(() => localStorage.setItem("portfolio.language", "ru"));
    await ctx.route(contentRoute, route => route.fulfill({
      contentType: "application/javascript; charset=utf-8",
      body: script + "\n" + change + "\n",
    }));
  });
  try {
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.ok(!(await page.locator(picker).isVisible()));
    assert.deepEqual(await page.locator('[data-copy="githubLinkLabel"]').allTextContents(),
      ["View on GitHub", "View on GitHub", "View on GitHub"]);
    const marks = await page.locator(".project-card .github-mark").all();
    assert.equal(marks.length, 3);
    for (const mark of marks) assert.ok(await mark.isVisible());
    assert.equal(await page.locator("#github-new-tab-hint").textContent(), "Opens in a new tab.");
    assert.match(await page.locator('[data-copy="privacyText"]').textContent(),
      /GitHub's privacy policy applies when you visit/);
    await page.locator(menu).click();
    await page.locator(nav + ' a[href="#education"]').click();
    await page.waitForURL("**/#education");
    assert.equal(await page.evaluate(() => localStorage.getItem("portfolio.language")), "ru");
    assert.deepEqual(errors, []);
    return "English GitHub labels, icons and privacy text preserved; picker hidden; mobile menu works";
  } finally {
    await context.close();
  }
}

async function legacyHasOwn() {
  const { context, page, errors } = await open({}, ctx => ctx.addInitScript(() => {
    Object.defineProperty(Object, "hasOwn", { configurable: true, value: undefined });
    localStorage.setItem("portfolio.language", "kk");
  }));
  try {
    const visible = await page.locator(picker).isVisible();
    const language = await page.locator("html").getAttribute("lang");
    assert.ok(visible && language === "kk" && errors.length === 0,
      "saved language=" + language + ", picker visible=" + visible + ", error=" + errors.join(", "));
    await page.locator(picker).selectOption("ru");
    assert.equal(await page.locator("html").getAttribute("lang"), "ru");
    return "saved kk restored, picker visible, switched to ru, 0 uncaught errors";
  } finally {
    await context.close();
  }
}

async function legacyMediaQuery() {
  const { context, page, errors } = await open({ viewport: mobile }, ctx => ctx.addInitScript(() => {
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = query => {
      const media = matchMedia(query);
      return {
        get matches() { return media.matches; },
        addListener(handler) { media.addEventListener("change", handler); },
      };
    };
  }));
  try {
    const visible = await page.locator(picker).isVisible();
    assert.ok(visible && errors.length === 0,
      "picker visible=" + visible + ", menu expanded=" +
      await page.locator(menu).getAttribute("aria-expanded") + ", error=" + errors.join(", "));
    await page.locator(menu).click();
    assert.ok(await page.locator(nav).isVisible());
    await page.setViewportSize(desktop);
    await page.locator(menu).waitFor({ state: "hidden" });
    assert.ok(await page.locator(nav).isVisible());
    await page.setViewportSize(mobile);
    await page.locator(menu).waitFor({ state: "visible" });
    assert.ok(!(await page.locator(nav).isVisible()));
    await page.locator(menu).click();
    assert.equal(await page.locator(menu).getAttribute("aria-expanded"), "true");
    assert.deepEqual(errors, []);
    return "language picker, mobile menu and desktop/mobile resize all worked; 0 uncaught errors";
  } finally {
    await context.close();
  }
}

async function plainText() {
  const script = fs.readFileSync(path.join(project, "content.js"), "utf8");
  const { context, page, errors } = await open({}, ctx => ctx.route(contentRoute, route => route.fulfill({
    contentType: "application/javascript; charset=utf-8",
    body: script + '\nwindow.portfolioContent.en.heroIntro = "<b>QA sample</b>";\n',
  })));
  try {
    const intro = page.locator('[data-copy="heroIntro"]');
    assert.equal(await intro.textContent(), "<b>QA sample</b>");
    assert.equal(await intro.locator("b").count(), 0);
    assert.deepEqual(errors, []);
    return "sample markup displayed as literal text, with no nested HTML element";
  } finally {
    await context.close();
  }
}

async function invalidLanguage() {
  const { context, page, errors } = await open();
  try {
    for (const code of ["fr", "__proto__", "constructor"]) {
      await page.evaluate(value => localStorage.setItem("portfolio.language", value), code);
      await page.reload();
      assert.equal(await page.locator("html").getAttribute("lang"), "en");
      assert.equal(await page.locator(picker).inputValue(), "en");
    }
    assert.deepEqual(errors, []);
    return "fr and two inherited property names used English; 0 uncaught errors";
  } finally {
    await context.close();
  }
}

async function blockedWrite() {
  const { context, page, errors } = await open({}, ctx => ctx.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException("QA sample", "QuotaExceededError"); };
  }));
  try {
    await page.locator(picker).selectOption("ru");
    assert.equal(await page.locator("html").getAttribute("lang"), "ru");
    assert.equal(await page.evaluate(() => localStorage.getItem("portfolio.language")), null);
    await page.reload();
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.deepEqual(errors, []);
    return "Russian appeared on the open page; no value saved; reload used English";
  } finally {
    await context.close();
  }
}

async function performance() {
  const samples = [];
  let bytes;
  for (let run = 0; run < 5; run++) {
    const { context, page, errors } = await open();
    try {
      await page.waitForFunction(() => performance.getEntriesByType("navigation")[0]?.loadEventEnd > 0);
      const timing = await page.evaluate(() => {
        const navigation = performance.getEntriesByType("navigation")[0];
        const local = [navigation, ...performance.getEntriesByType("resource")].filter(entry =>
          new URL(entry.name).origin === location.origin);
        return {
          ms: navigation.loadEventEnd - navigation.startTime,
          bytes: local.reduce((total, entry) => total + entry.decodedBodySize, 0),
          count: local.length,
        };
      });
      assert.equal(timing.count, 4);
      assert.deepEqual(errors, []);
      samples.push(timing.ms);
      bytes = timing.bytes;
    } finally {
      await context.close();
    }
  }
  const median = [...samples].sort((a, b) => a - b)[2];
  assert.ok(Math.max(...samples) < 3000, JSON.stringify(samples));
  return "five fresh local loads in ms " + samples.map(value => value.toFixed(0)).join(", ") +
    "; median " + median.toFixed(0) + " ms, four files, " + bytes + " body bytes";
}

async function main() {
  browser = await startBrowser();
  try {
    await example("T18", "Text contrast", contrast);
    await example("T19", "Translation file load error", missingContent);
    await example("T20", "Browser API simulation without Object.hasOwn", legacyHasOwn);
    await example("T21", "Legacy-only media query events in browser simulation", legacyMediaQuery);
    await example("T22", "Safe literal text", plainText);
    await example("T23", "Local loading performance", performance);
    await example("T24", "Reject invalid saved language codes", invalidLanguage);
    await example("T25", "Language storage write fails", blockedWrite);
    await example("R01", "Outdated translation file", () => checkTranslationFallback(
      'window.portfolioContentVersion = "old-release"; window.portfolioContent.en.privacyText = "Old privacy text.";'
    ));
    await example("R02", "Incomplete Russian translations", () => checkTranslationFallback(
      "delete window.portfolioContent.ru.githubLinkLabel;"
    ));
    console.log("Supplemental totals " + passed + " passed, " + failed + " failed.");
    if (failed) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
