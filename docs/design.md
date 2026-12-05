# Portfolio design

## Sitemap

One page has seven named sections. The header and mobile menu link to Home,
Education, Subjects, Projects, Interests, Work, and Contact. The three
project links and the professional profile link open GitHub in a new tab.

## Layout

Desktop uses a horizontal header, a two-column introduction and education
area, and three project cards in a row. On narrow screens, the menu opens
below the header and the main content and cards stack. The original
dark colors, AY mark, timelines and small motion effects are shared across
all three languages. Keyboard focus follows the visible header order.

## Decisions

| Choice | Benefit | Trade-off |
| --- | --- | --- |
| Four static runtime files | Easy to review and upload to InfinityFree. The English page can open without JavaScript. | Editing translated content requires updating the HTML default and the matching copy version. |
| Save only the language code in localStorage | A returning visitor sees the last language on the same browser and origin. | Private browsing or blocked storage can prevent saving. The visitor can still switch languages on the open page. |
| Use GitHub for projects and contact | Visitors can see the original project pages and open an approved professional profile. | GitHub availability and privacy rules apply when a visitor follows a link. |

See the editable [use cases](diagrams/task3-use-case.puml),
[components](diagrams/task3-components.mmd), and [license and asset notes](../LICENSE.md).
