# AY Portfolio

This is the Task 4 portfolio for Alkhan Yerdaulet, an Information Systems student at KBTU. It shows his education, university subjects, academic projects, interests, achievements, work and career plans. The Contact and Privacy section shows the privacy statement. An approved contact link is pending.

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
└── docs/
    └── diagrams/
        ├── task3-use-case.puml
        └── task3-components.mmd
```

| File | Purpose |
| --- | --- |
| `index.html` | Page sections and English text. |
| `styles.css` | Colors, layout and small effects. |
| `content.js` | English, Kazakh and Russian text. |
| `app.js` | Mobile navigation and language choice. |
| `AGENTS.md` | Project rules and checks. |
| `docs/diagrams/` | Editable PlantUML and Mermaid diagrams from Task 3. |

## Run locally

1. Open a terminal in the `ay-portfolio` folder. Use Python 3.
2. Start the local server.

   ```powershell
   python -m http.server 8000 --bind 127.0.0.1
   ```

3. Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in a browser.
4. Press **Ctrl+C** in the terminal when you want to stop the server.

## Deploy to InfinityFree later

1. After the site owner approves deployment, open the free hosting account in InfinityFree. [InfinityFree free hosting](https://www.infinityfree.com/)
2. Open the File Manager for the chosen domain. Upload `index.html`, `styles.css`, `content.js` and `app.js` together in that domain’s `htdocs` folder. [InfinityFree file upload guide](https://forum.infinityfree.com/t/why-are-my-files-deleted-after-uploading-them/49310)
3. Open the site address. Check the menu, all three languages and a mobile layout.

## Known limitations

- This version is local. The InfinityFree setup and checks are for a later task.
- The contact link needs an approved professional profile from the site owner.
- The language choice stays in the same browser and site address. If storage is blocked, the language still changes on the open page. A visit without a valid saved choice starts in English.
- The website needs its JavaScript for language switching. The English text and section links are in the HTML.
