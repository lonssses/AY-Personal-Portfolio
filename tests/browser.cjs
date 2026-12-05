const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { localUrl, startBrowser } = require('./browser-tools.cjs');

const url = localUrl(process.argv[2]);
const project = path.resolve(__dirname, '..');
const sections = ['home', 'education', 'subjects', 'projects', 'interests', 'work', 'contact'];
const storageKey = 'portfolio.language';
const locales = {
  en: ['Home', 'Privacy statement', 'View on GitHub', 'My GitHub profile'],
  ru: ['Главная', 'Заявление о конфиденциальности', 'Посмотреть на GitHub', 'Мой профиль на GitHub'],
  kk: ['Басты бет', 'Құпиялық туралы мәлімдеме', 'GitHub-та көру', 'Менің GitHub профилім'],
};
const repos = [
  ['Smart Campus Room Availability Checker', 'https://github.com/lonssses/Smart-Campus-Assignment-04'],
  ['KinoPoisk NotFake', 'https://github.com/Ne1vAlan/Kinopoisk-NotFake'],
  ['Student-Marketplace', 'https://github.com/App1epli/Student-Marketplace'],
];

async function testPage(browser, action, options = {}) {
  const { allowPopup, init, ...contextOptions } = options;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...contextOptions });
  const errors = [];
  const sources = new Set();

  try {
    if (init) await context.addInitScript(init);
    await context.route('**/*', async route => {
      const request = route.request();
      const destination = new URL(request.url());
      if (destination.origin === url.origin) {
        sources.add(destination.pathname);
        return route.continue();
      }
      if (allowPopup && request.isNavigationRequest() && repos.some(([, repo]) => repo === request.url())) {
        if ((await request.allHeaders()).referer) errors.push('External navigation has a referrer');
        return route.fulfill({ body: '<link rel="icon" href="data:,"><main>Local QA popup</main>', contentType: 'text/html' });
      }
      if (['https:', 'http:'].includes(destination.protocol)) {
        errors.push('Unexpected HTTP request: ' + request.url());
        return route.abort();
      }
      return route.continue();
    });

    const page = await context.newPage();
    page.setDefaultTimeout(6500);
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(url.href);
    assert.equal(response.status(), 200);
    const result = await action(page, context);
    assert.deepEqual(errors, []);
    assert.deepEqual([...sources].sort(), ['/', '/app.js', '/content.js', '/styles.css']);
    return result;
  } finally {
    await context.close();
  }
}

async function checkHome(page) {
  assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), 'Alkhan Yerdaulet');
  const intro = await page.locator('#home').innerText();
  assert.match(intro, /Information Systems at KBTU/);
  assert.match(intro, /I work at Tele2 in internet services/);
  const education = await page.locator('#education').innerText();
  assert.match(education, /Lyceum No\. 39/);
  assert.match(education, /KBTU/);
  assert.equal(await page.locator('#subjects li').count(), 11);
  for (const [title] of repos) {
    assert.ok(await page.getByRole('heading', { name: title, exact: true }).isVisible());
  }
  const contact = page.locator('#contact a');
  assert.equal(await contact.getAttribute('href'), 'https://github.com/lonssses');
  assert.equal(await contact.getAttribute('target'), '_blank');
  assert.equal(await contact.getAttribute('rel'), 'noopener noreferrer');
  return 'Home 200. Name, KBTU, Tele2, Lyceum No. 39, 11 subjects, 3 projects and safe GitHub contact matched.';
}

async function checkCopy(page, locale) {
  const data = await page.evaluate(language => {
    const dictionary = window.portfolioContent[language];
    const bound = new Set(['pageTitle', 'metaDescription']);
    const mismatches = [];
    for (const node of document.querySelectorAll('[data-copy], [data-copy-label]')) {
      const key = node.dataset.copy || node.dataset.copyLabel;
      const actual = node.dataset.copy ? node.textContent.trim() : node.getAttribute('aria-label');
      if (actual !== dictionary[key]) mismatches.push(key);
      bound.add(key);
    }
    if (document.title !== dictionary.pageTitle) mismatches.push('pageTitle');
    if (document.querySelector('meta[name="description"]').content !== dictionary.metaDescription) mismatches.push('metaDescription');
    return { count: bound.size, expected: Object.keys(dictionary).sort(), bound: [...bound].sort(), mismatches };
  }, locale);
  assert.deepEqual(data.bound, data.expected);
  assert.deepEqual(data.mismatches, []);
  assert.equal(await page.locator('html').getAttribute('lang'), locale);
  assert.equal(await page.locator('#language-picker').inputValue(), locale);
  const [home, privacy, github, contact] = locales[locale];
  assert.equal(await page.locator('#site-nav a[href="#home"]').innerText(), home);
  assert.equal(await page.locator('#contact [data-copy="privacyTitle"]').innerText(), privacy);
  assert.equal(await page.locator('#contact a').innerText(), contact);
  for (const label of await page.locator('[data-copy="githubLinkLabel"]').all()) {
    assert.equal(await label.innerText(), github);
  }
  return data.count;
}

async function choose(page, code) {
  await page.locator('#language-picker').selectOption(code);
  return checkCopy(page, code);
}

async function navigate(page, mobile) {
  const nav = page.locator('#site-nav');
  const menu = page.locator('#menu-toggle');
  assert.deepEqual(await nav.locator('a').evaluateAll(nodes => nodes.map(node => node.hash.slice(1))), sections);
  for (const id of sections) {
    if (mobile) await menu.click();
    await nav.locator('a[href="#' + id + '"]').click();
    await page.waitForURL(current => current.hash === '#' + id);
    assert.ok(await page.locator('#' + id).isVisible());
    if (mobile) {
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      assert.equal(await nav.isVisible(), false);
      assert.equal(await page.evaluate(() => document.activeElement.id), id);
    } else {
      const bounds = await page.locator('#' + id).boundingBox();
      const header = await page.locator('.site-header').boundingBox();
      assert.ok(bounds.y < 900 && bounds.y + bounds.height > header.height, id + ' must be visible below the header');
    }
  }
}

async function checkResponsive(page, widths, stacked) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const locale of Object.keys(locales)) {
      await choose(page, locale);
      const metrics = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('.project-card')].map(card => card.getBoundingClientRect());
        return { width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
          xs: cards.map(card => card.x), ys: cards.map(card => card.y) };
      });
      assert.equal(metrics.scrollWidth, metrics.width, 'Overflow at ' + width + '/' + locale);
      if (stacked) {
        assert.equal(new Set(metrics.xs).size, 1);
        assert.ok(metrics.ys[0] < metrics.ys[1] && metrics.ys[1] < metrics.ys[2]);
        assert.equal(await page.locator('#menu-toggle').isVisible(), true);
      } else {
        assert.equal(new Set(metrics.ys).size, 1);
        assert.ok(metrics.xs[0] < metrics.xs[1] && metrics.xs[1] < metrics.xs[2]);
        assert.equal(await page.locator('#site-nav').isVisible(), true);
      }
    }
  }
  return widths.join(', ') + ' px, all 3 languages. ' + (stacked ? 'Cards stacked' : 'Cards in one row') + '. No horizontal overflow.';
}

async function repoCase(page, index) {
  const [title, repo] = repos[index];
  const card = page.locator('.project-card').nth(index);
  assert.equal(await card.locator('h3').innerText(), title);
  assert.equal(await card.getAttribute('href'), repo);
  assert.equal(await card.getAttribute('target'), '_blank');
  assert.deepEqual((await card.getAttribute('rel')).split(/\s+/).sort(), ['noopener', 'noreferrer']);
  assert.ok(await card.locator('.github-mark').isVisible());
  const [popup] = await Promise.all([page.waitForEvent('popup'), card.locator('.project-art').click()]);
  try {
    await popup.waitForLoadState('domcontentloaded');
    assert.equal(popup.url(), repo);
    assert.equal(await popup.evaluate(() => window.opener === null), true);
    assert.equal(await popup.locator('main').innerText(), 'Local QA popup');
    assert.equal(page.url(), url.href);
  } finally {
    await popup.close();
  }
  return 'Exact URL, separate tab, null opener and no referrer. Popup used a local test response.';
}

async function focusState(page) {
  return page.evaluate(() => {
    const target = document.activeElement;
    const css = getComputedStyle(target);
    return {
      id: target.id,
      card: target.classList.contains('project-card'),
      visible: target.matches(':focus-visible'),
      outline: Number.parseFloat(css.outlineWidth),
      style: css.outlineStyle,
    };
  });
}

async function keyboard(page) {
  await page.keyboard.press('Tab');
  assert.match(await page.evaluate(() => document.activeElement.className), /skip-link/);
  await page.keyboard.press('Enter');
  assert.equal((await focusState(page)).id, 'main-content');
  let reached = 0;
  for (let step = 0; step < 24 && reached < 3; step++) {
    await page.keyboard.press('Tab');
    const state = await focusState(page);
    if (state.card) {
      assert.equal(state.visible, true);
      assert.equal(state.style, 'solid');
      assert.ok(state.outline >= 2);
      reached += 1;
    }
  }
  assert.equal(reached, 3);
  return 'Tab + Enter focused main content. Three project links had a visible 2 px or wider solid outline.';
}

async function accessibility(page) {
  assert.equal(await page.getByRole('main').count(), 1);
  assert.equal(await page.getByRole('navigation', { name: 'Main navigation' }).count(), 1);
  assert.equal(await page.getByRole('combobox', { name: 'Language' }).count(), 1);
  assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1);
  for (const [title] of repos) {
    const link = page.getByRole('link', { name: title + ' View on GitHub', exact: true });
    assert.equal(await link.count(), 1);
    const descriptionId = await link.getAttribute('aria-describedby');
    assert.equal(await page.locator('#' + descriptionId).innerText(), 'Opens in a new tab.');
  }
  return 'One main, one named navigation, one labeled language picker, one H1 and 3 named project links with new-tab hints.';
}

async function utf8(page) {
  for (const file of ['index.html', 'styles.css', 'app.js', 'content.js']) {
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(path.join(project, file)));
    assert.ok(!decoded.includes('\uFFFD'));
  }
  assert.equal(await page.evaluate(() => document.characterSet), 'UTF-8');
  await choose(page, 'ru');
  const ru = await page.locator('main').innerText();
  assert.match(ru, /Моё образование/);
  assert.match(ru, /Третье место/);
  await choose(page, 'kk');
  const kk = await page.locator('main').innerText();
  assert.match(kk, /ҚБТУ/);
  assert.match(kk, /№ 39 лицей/);
  assert.match(kk, /Сызықтық алгебра/);
  return 'All 4 files decoded as UTF-8. Browser showed Russian ё and Kazakh Қ, і and қ correctly.';
}

async function main() {
  const browser = await startBrowser();
  const passed = [];
  const failed = [];
  const skipped = [];
  console.log('Chrome ' + browser.version() + ' | ' + url.href);
  const test = async (id, name, action, options, target = browser) => {
    try {
      const evidence = await testPage(target, action, options);
      passed.push(id);
      console.log(id + ' PASS | ' + name + ' | ' + evidence);
    } catch (error) {
      failed.push(id);
      console.error(id + ' FAIL | ' + name + ' | ' + error.message);
    }
  };

  try {
    await test('T01', 'Home and approved facts', checkHome);
    await test('T02', 'All seven desktop navigation links', async page => {
      await navigate(page, false);
      return 'Seven clicks reached the matching hashes and visible sections.';
    });
    await test('T03', 'English in a fresh browser session', async page => {
      const count = await checkCopy(page, 'en');
      assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), null);
      return 'Default en and ' + count + ' copy keys including metadata. No saved language before any choice.';
    });
    await test('T04', 'Switch to Russian', async page => {
      return 'ru and ' + (await choose(page, 'ru')) + ' copy keys matched, including navigation, privacy and project labels.';
    });
    await test('T05', 'Switch to Kazakh', async page => {
      return 'kk and ' + (await choose(page, 'kk')) + ' copy keys matched, including navigation, privacy and project labels.';
    });
    await test('T06', 'Language persists after refresh', async page => {
      for (const locale of ['kk', 'ru', 'en']) {
        await choose(page, locale);
        await page.reload();
        await checkCopy(page, locale);
        assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), [storageKey]);
        assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), locale);
      }
      return 'kk, ru and en survived reload. Only one storage key, portfolio.language.';
    });
    await test('T07', 'Desktop responsive layout', page => checkResponsive(page, [1024, 1280, 1440], false));
    await test('T08', 'Mobile responsive layout', page => checkResponsive(page, [320, 390, 767], true), { viewport: { width: 390, height: 844 } });
    await test('T09', 'Mobile menu and focus', async page => {
      const menu = page.locator('#menu-toggle');
      await menu.focus();
      await page.keyboard.press('Space');
      assert.equal(await menu.getAttribute('aria-expanded'), 'true');
      assert.equal(await page.locator('#site-nav').isVisible(), true);
      for (const locale of ['en', 'ru', 'kk']) {
        await choose(page, locale);
        await menu.focus();
        await page.keyboard.press('Tab');
        assert.equal((await focusState(page)).id, 'language-picker');
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.hash), '#home');
        await page.keyboard.press('Shift+Tab');
        assert.equal((await focusState(page)).id, 'language-picker');
      }
      await page.keyboard.press('Escape');
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      assert.equal((await focusState(page)).id, 'menu-toggle');
      await navigate(page, true);
      return 'Tab order matched the mobile layout in all languages. Escape and all 7 links moved focus correctly.';
    }, { viewport: { width: 390, height: 844 } });
    for (const [index, [title]] of repos.entries()) {
      await test('T' + (10 + index), title + ' GitHub link', page => repoCase(page, index), { allowPopup: true });
    }
    await test('T13', 'Keyboard and visible focus', keyboard);
    await test('T14', 'Accessibility names and page structure', accessibility);
    await test('T15', 'Blocked localStorage', async page => {
      await checkCopy(page, 'en');
      await choose(page, 'ru');
      await page.reload();
      await checkCopy(page, 'en');
      return 'With storage throwing SecurityError, ru still worked. Reload used en and no page error.';
    }, {
      init: () => Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new DOMException('Storage disabled for QA', 'SecurityError'); },
      }),
    });
    await test('T16', 'UTF-8 source and displayed characters', utf8);

    let second;
    try {
      second = await startBrowser('msedge');
    } catch (error) {
      skipped.push('T17');
      console.log('T17 NOT TESTED | Edge browser compatibility | ' + error.message.split('\n')[0]);
    }
    if (second) {
      try {
        const session = await second.newBrowserCDPSession();
        const versionInfo = await session.send('Browser.getVersion');
        const version = /Edg\/([\d.]+)/.exec(versionInfo.userAgent)?.[1] || second.version();
        await session.detach();
        await test('T17', 'Edge browser compatibility', async page => {
          await checkHome(page);
          await navigate(page, false);
          for (const locale of ['ru', 'kk', 'en']) {
            await choose(page, locale);
            await page.reload();
            await checkCopy(page, locale);
          }
          await page.setViewportSize({ width: 390, height: 844 });
          await navigate(page, true);
          return 'Microsoft Edge ' + version + ' (Chromium); home, 7 desktop and 7 mobile links, all 3 languages and refresh worked.';
        }, {}, second);
      } finally {
        await second.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log(passed.length + ' passed, ' + failed.length + ' failed, ' + skipped.length + ' not tested.');
  if (failed.length) process.exitCode = 1;
}

main().catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
});
