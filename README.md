# AY Portfolio

This is the portfolio for Alkhan Yerdaulet, an Information Systems student at KBTU. It shows his education, university subjects, academic projects, interests, achievements, work and career plans. Contact and Privacy links to his approved public GitHub profile and explains visitor privacy.

[Open the public portfolio](https://alkhan-portfolio.ifree.page/).

## Technologies

- HTML5 gives the page its headings, sections and links.
- CSS3 sets the dark theme, responsive layout and small effects. It respects the reduced-motion setting.
- Vanilla JavaScript changes the language and opens the mobile menu.
- Browser `localStorage` saves the selected language under `portfolio.language`.

The site has four static files. It needs no build step or package install.

## File structure

```text
ay-portfolio/
├── index.html
├── styles.css
├── content.js
├── app.js
├── README.md
├── AGENTS.md
├── docs/
│   ├── task7-review.md
│   └── diagrams/
│       ├── task3-use-case.puml
│       └── task3-components.mmd
└── tests/
```

| File | Purpose |
| --- | --- |
| `index.html` | Page sections and English text. |
| `styles.css` | Colors, layout and small effects. |
| `content.js` | English, Kazakh and Russian text. |
| `app.js` | Mobile navigation and language choice. |
| `AGENTS.md` | Project rules and checks. |
| `docs/diagrams/` | Editable PlantUML and Mermaid diagrams from Task 3. |
| `docs/task7-review.md` | Task 7 decisions and open findings. |
| `tests/` | Scripts for local checks. |

See the [design](docs/design.md), [requirements traceability](docs/traceability.md)
and [license and asset notes](LICENSE.md).

## Run locally

1. Open a terminal in the `ay-portfolio` folder. Use Python 3.
2. Start the local server.

   ```powershell
   python -m http.server 8000 --bind 127.0.0.1
   ```

3. Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in a browser.
4. Press **Ctrl+C** in the terminal when you want to stop the server.

## Run the tests

Run these commands in the `ay-portfolio` folder with Node.js. Keep the local server open for the two browser scripts.

```powershell
node --check app.js
node --check content.js
node tests/translations.cjs
node tests/browser.cjs http://127.0.0.1:8000/
node tests/supplement.cjs http://127.0.0.1:8000/
node tests/source-audit.cjs
git diff --check
```

The browser scripts use an existing Playwright setup and Chrome. They can also check Edge when it is available. If Node cannot find Playwright, set `PORTFOLIO_PLAYWRIGHT` to the full path of the Playwright module. Use `PORTFOLIO_CHROME` and `PORTFOLIO_EDGE` for custom browser paths. The other scripts use Node.js and Git from the project folder.

## Change translations

Keep `data-copy-version` on `<html>` in `index.html` equal to `window.portfolioContentVersion` in `content.js`. Use the same version in the `?v=` links for the style sheet and two scripts. Increase the version when any of those assets changes so returning browsers fetch the new files. Keep the English HTML text in sync with the English translations. Commit and deploy the four files together.

## Deploy to InfinityFree

1. After the site owner approves deployment, open the free hosting account in InfinityFree. [InfinityFree free hosting](https://www.infinityfree.com/)
2. Open the File Manager for the chosen domain. Upload `index.html`, `styles.css`, `content.js` and `app.js` from the same Git commit into that domain’s `htdocs` folder. [InfinityFree file upload guide](https://forum.infinityfree.com/t/why-are-my-files-deleted-after-uploading-them/49310)
3. Open the public HTTPS address and check that its certificate is valid for the domain. Open the HTTP address and check that it redirects to HTTPS. Check that the page, styles and scripts load over HTTPS. [InfinityFree HTTPS guide](https://forum.infinityfree.com/t/why-ssl-doesnt-work-on-www-subdomains-and-other-free-subdomain-ssl-issues/116209)
4. In a normal browser, check all seven section links, the mobile menu, keyboard focus, all three languages, language after refresh, GitHub links and the privacy text. [InfinityFree browser check](https://forum.infinityfree.com/t/browser-security-system-features-and-limitations/49353)
5. Under normal network conditions, open the browser Network panel, turn off the cache there and reload the public page at least three times. Record the page load time for each run, the device, the browser and the results. Task 1 NFR-06 sets a target of three seconds or less. Mark the live check **PASS** if all runs meet the target, or **FAIL** if a run is over the target.

The first public release was checked on 5 December 2026. Chrome load times
with the cache off were 779 ms, 812 ms and 859 ms. Repeat the checks for each new release.

## Known limitations

- InfinityFree may show a browser check on the first visit.
- Physical phone and Safari with VoiceOver checks need a device and tester.
- The language choice stays in the same browser and site address. If storage is blocked, the language still changes on the open page. A visit without a valid saved choice starts in English.
- The website needs its JavaScript for language switching. The English text and section links are in the HTML.
