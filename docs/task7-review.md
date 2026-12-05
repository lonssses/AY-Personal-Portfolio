# Task 7 review follow-up

## Review findings

| Finding | Evidence | Next check |
| --- | --- | --- |
| F03 — Mobile focus order | `index.html:21` and `styles.css:112` put the menu links before the language picker in the HTML. The picker appears above the open menu on mobile. Task 6 did not check that exact order. | Open the menu at 390 px. Follow Tab and Shift+Tab in all three languages. Check the desktop order too. |
| F04 — Safari list reading | `styles.css:350` hides list markers. Safari may stop announcing Subjects, Interests and Achievements as lists. This comes from the code review. [MDN list accessibility notes](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/list-style#accessibility) | Use Safari with VoiceOver. Check that it announces each list and its items. |
| F05 — Repeat the tests from Git | The `tests/` folder holds the test scripts, and the README gives the commands. The browser scripts use an existing test setup. | Follow the README from a fresh Git copy and record the results. |
| F06 — Task 3 diagrams | Both files in `diagrams/` are the original Task 3 diagrams. The GitHub links were added later. | When updating the design, compare the GitHub links and new-tab behavior with the diagram. |

The professional profile link and live InfinityFree checks are pending. A physical phone check and feedback from another person are also pending.

## Owner decisions

| Decision | Status | Reason and evidence |
| --- | --- | --- |
| One static website with four runtime files | Accepted | The site has no build step and is easy to upload. Task 6 tested the section links and the three languages. |
| Save the language choice with `localStorage` | Accepted | The browser can restore the choice after refresh. Task 6 T06 checked all three languages. T15 and T25 checked storage errors. |
| Clickable GitHub project cards | Accepted | The whole card works as one link. Task 6 T10–T14 checked the links and keyboard focus. T26 checked the public URLs. |
| Add HTTPS and public load checks to the README | Correction approved | Task 1 NFR-05 requires HTTPS. NFR-06 gives a three-second load target under normal network conditions. The README now covers these live checks. |
| Remove Lyceum No. 39 | Rejected | Task 1 FR-02 and AC-02 require the previous school. Task 6 T01 confirmed it is visible. |
