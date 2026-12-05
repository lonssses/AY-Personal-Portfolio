# Project rules

## Project scope

Work on the one-page portfolio for Software Engineering TSIS #01. Use the public facts approved in Task 2 and the layout and diagrams from Task 3. Keep the website ready for static hosting on InfinityFree. Task 4 runs locally.

## Coding conventions

- Use semantic HTML5, CSS3 and vanilla JavaScript.
- Keep the runtime in `index.html`, `styles.css`, `content.js` and `app.js`. Use relative paths and UTF-8 text.
- Keep the English HTML in sync with the English text in `content.js`. Use the same translation keys for English, Kazakh and Russian.
- Keep section IDs stable. Reuse styles for cards, headings and links. Keep focus visible and respect reduced motion.
- Use clear names and small changes. Use system fonts and keep any new outside asset or code within its license terms.

## Safe commands

Run these in the project folder. The local server listens only on this computer.

```powershell
python -m http.server 8000 --bind 127.0.0.1
node --check content.js
node --check app.js
git status --short
git diff --check
git diff --cached --check
```

## Forbidden actions

- Keep login, databases, tracking, payments and external APIs out of the site.
- Keep credentials and private personal information out of the files and Git.
- Keep made-up facts, dates, skills, awards, project details and contact information out of the site.
- Keep packages out of the runtime. Preserve existing Git history and unrelated work.

## Acceptance criteria

- The page shows Home and About Me, Education, University Subjects, Academic Projects, Interests and Achievements, Work Experience and Future Plans, and Contact and Privacy.
- Education shows KBTU and Lyceum No. 39. The page uses the approved facts and project names.
- Desktop and mobile layouts use the AY identity, dark colors, emerald accents, project cards and a timeline.
- The menu opens the right sections. English is the default, and the language picker also supports Kazakh and Russian.
- The browser saves only the chosen language code under `portfolio.language`. Language switching still works if browser storage is blocked.
- The privacy statement is visible. The contact link stays pending until the owner provides an approved professional profile.
- The README and both editable UML sources are present.

## Testing requirements

- Check both JavaScript files for syntax errors.
- Open the local site in a browser. Check desktop and mobile layouts, each jump link and the mobile menu. Use the keyboard to check that focus is visible.
- Switch to each language, reload and check that the selected language stays. Try a fresh browser session and a browser session with storage blocked.
- Check that the privacy statement is visible and the contact link stays pending. Review the files for private data and unsupported facts.
- Report the checks you actually run and any checks you could not run.

## Human approval requirements

Get the site owner’s approval before publishing, uploading or pushing to a remote service. Add the contact link only after the owner provides an approved profile. Ask before any destructive file or Git action. Routine local edits and checks can proceed.
