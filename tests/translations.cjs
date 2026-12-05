"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const project = path.join(__dirname, "..");
const html = readFileSync(path.join(project, "index.html"), "utf8");
const content = readFileSync(path.join(project, "content.js"), "utf8");
const app = readFileSync(path.join(project, "app.js"), "utf8");
const storageKey = "portfolio.language";

function attribute(markup, name) {
  return markup.match(new RegExp('\\s' + name + '="([^"]*)"'))?.[1];
}

function element(properties = {}, attributes = {}) {
  const handlers = new Map();
  return {
    ...properties,
    addEventListener(name, handler) { handlers.set(name, handler); },
    getAttribute(name) { return attributes[name] ?? null; },
    setAttribute(name, value) { attributes[name] = String(value); },
    dispatch(name, event) {
      assert.ok(handlers.has(name), "Missing handler for " + name);
      handlers.get(name)(event);
    },
  };
}

function boot(savedLanguage, alterContent = () => {}) {
  // The real site supplies the copy and startup code. This stub exposes only the DOM it needs.
  const htmlTag = html.match(/<html\b[^>]*>/)[0];
  const documentElement = {
    lang: attribute(htmlTag, "lang"),
    dataset: { copyVersion: attribute(htmlTag, "data-copy-version") },
  };
  const description = {
    content: attribute(html.match(/<meta\b[^>]*name="description"[^>]*>/)[0], "content"),
  };
  const textNodes = [...html.matchAll(/<([a-z][\w-]*)\b[^<>]*\bdata-copy="([^"]+)"[^<>]*>([^<>]*)<\/\1>/gi)]
    .map(([, , copy, textContent]) => ({ dataset: { copy }, textContent }));
  const labelNodes = [...html.matchAll(/<[a-z][\w-]*\b[^<>]*\bdata-copy-label="([^"]+)"[^<>]*>/gi)]
    .map(([tag, copyLabel]) =>
      element({ dataset: { copyLabel } }, { "aria-label": attribute(tag, "aria-label") }));
  assert.equal(textNodes.length, [...html.matchAll(/\sdata-copy="/g)].length);
  assert.equal(labelNodes.length, [...html.matchAll(/\sdata-copy-label="/g)].length);
  assert.ok(textNodes.length && labelNodes.length);

  const control = {
    hidden: /\shidden\b/.test(html.match(/<div\b[^>]*class="language-control"[^>]*>/)[0]),
    before() {},
    after() {},
  };
  const select = html.match(/<select\b[^>]*id="language-picker"[^>]*>([\s\S]*?)<\/select>/)[1];
  const options = [...select.matchAll(/<option\b([^>]*)>/g)]
    .map(([, tag]) => ({ value: attribute(tag, "value") }));
  const picker = element({ options, closest() { return control; } });

  const header = element();
  const menuMarkup = html.match(/<button\b[^>]*id="menu-toggle"[^>]*>/)[0];
  const menu = element({ hidden: /\shidden\b/.test(menuMarkup) }, {
    "aria-expanded": attribute(menuMarkup, "aria-expanded"),
  });
  const nav = element({ hidden: false, contains() { return false; } });
  const navMarkup = html.match(/<nav\b[^>]*id="site-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
  const target = { focused: false, focus() { this.focused = true; } };

  const document = {
    documentElement,
    title: html.match(/<title>([^<]*)<\/title>/)[1],
    querySelector(selector) {
      return ({
        ".site-header": header,
        ".language-control": control,
        "#menu-toggle": menu,
        "#site-nav": nav,
        "#language-picker": picker,
        'meta[name="description"]': description,
      })[selector];
    },
    querySelectorAll(selector) {
      return ({ "[data-copy]": textNodes, "[data-copy-label]": labelNodes })[selector];
    },
    getElementById(id) {
      assert.equal(id, "projects");
      return target;
    },
  };

  const writes = [];
  const window = { matchMedia() { return { matches: false, addEventListener() {} }; } };
  const context = vm.createContext({
    document,
    window,
    localStorage: {
      getItem(key) {
        assert.equal(key, storageKey);
        return savedLanguage;
      },
      setItem(key, value) { writes.push([key, value]); },
    },
  });

  function readPage() {
    return {
      language: documentElement.lang,
      title: document.title,
      description: description.content,
      text: textNodes.map(node => node.textContent),
      labels: labelNodes.map(node => node.getAttribute("aria-label")),
    };
  }

  const fallback = readPage();
  vm.runInContext(content, context, { filename: "content.js" });
  alterContent(window);
  vm.runInContext(app, context, { filename: "app.js" });

  return {
    control, picker, fallback, readPage, writes, translations: window.portfolioContent,
    textKeys: textNodes.map(node => node.dataset.copy),
    labelKeys: labelNodes.map(node => node.dataset.copyLabel),
    checkMobileMenu() {
      assert.equal(menu.hidden, false);
      assert.equal(nav.hidden, true);
      menu.dispatch("click");
      assert.equal(nav.hidden, false);
      assert.equal(menu.getAttribute("aria-expanded"), "true");
      const projects = navMarkup.match(/<a\b[^>]*href="#projects"[^>]*>/)[0];
      const hash = attribute(projects, "href");
      nav.dispatch("click", { button: 0, target: { closest() { return { hash }; } } });
      assert.equal(nav.hidden, true);
      assert.equal(target.focused, true);
    },
  };
}

function assertTranslated(page, language) {
  const copy = page.translations[language];
  assert.equal(page.control.hidden, false);
  assert.equal(page.picker.value, language);
  assert.deepEqual(page.readPage(), {
    language,
    title: copy.pageTitle,
    description: copy.metaDescription,
    text: page.textKeys.map(key => copy[key]),
    labels: page.labelKeys.map(key => copy[key]),
  });
}

for (const [language, next] of [["en", "ru"], ["ru", "kk"], ["kk", "en"]]) {
  test("Restores and switches " + language + " with complete matching translations", () => {
    const page = boot(language);
    assertTranslated(page, language);
    assert.deepEqual(page.writes, []);
    page.picker.value = next;
    page.picker.dispatch("change");
    assertTranslated(page, next);
    assert.deepEqual(page.writes, [[storageKey, next]]);
  });
}

const rejected = [
  ["a missing translation file", window => { delete window.portfolioContent; delete window.portfolioContentVersion; }],
  ["an old unversioned file", window => {
    delete window.portfolioContentVersion;
    for (const copy of Object.values(window.portfolioContent)) {
      delete copy.githubLinkLabel;
      delete copy.githubNewTabHint;
      copy.privacyText = "Older privacy text.";
    }
  }],
  ["a wrong version even with all keys", window => { window.portfolioContentVersion = "old"; }],
  ["a missing key in a different language", window => { delete window.portfolioContent.kk.githubLinkLabel; }],
  ["a blank translation", window => { window.portfolioContent.ru.navWork = " \t"; }],
  ["a non-string translation", window => { window.portfolioContent.en.metaDescription = 3; }],
];

for (const [scenario, alterContent] of rejected) {
  test("Keeps the English page and menu with " + scenario, () => {
    const page = boot("ru", alterContent);
    const actual = page.readPage();
    assert.deepEqual(actual, page.fallback);
    assert.equal(actual.language, "en");
    assert.ok(actual.text.includes("View on GitHub"));
    assert.ok(actual.text.includes("Opens in a new tab."));
    assert.match(actual.text[page.textKeys.indexOf("privacyText")], /project and profile links open GitHub/);
    assert.equal(page.control.hidden, true);
    assert.deepEqual(page.writes, []);
    page.checkMobileMenu();
  });
}
