# Design system

Values live in [`dashboard/assets/tokens.css`](../dashboard/assets/tokens.css). Pages use the role names, never a colour directly.

## Brand

XLWave Labs. Tagline: "Turning Ideas Into Intelligent Systems." Positioning: AI Automation, Business Intelligence, Project Management, and Applied AI Research.

Write short, factual sentences. State what was tested and what was not. Use the same status words everywhere: Released, Working prototype, In development, Planned, Archived.

## Colour

| Name | Value | Use |
|---|---|---|
| Ink | `#0D1726` | Header, hero, footer, text on light |
| Deep green | `#173D38` | Number strip, selected filter |
| Accent | `#368F76` | Rules, icons and shapes |
| Blue grey | `#A9B7C9` | Secondary text on ink |
| Beige | `#F5F2EB` | Page background |
| Link | `#226B57`, dark mode `#5FC2A4` | Links and small green text |

The accent has a contrast of 3.5 on beige, so it is for shapes only. The link colours reach 5.7 and 8.3. Body text needs at least 4.5.

## Type

| Font | Use |
|---|---|
| Space Grotesk | Headings and the name |
| Inter | Everything else |
| JetBrains Mono | Commands, dates and measured results |

Fonts are stored in the repository, so no request goes to another company. Chinese text uses the reader's system font.

## Space and shape

Spacing steps run from `--s1` (4 px) to `--s9` (96 px). Corners are 8, 10 or 14 px. There are no shadows.

## Components

- **Project cover:** every project has the same 16:9 cover, on the projects page and in the home page carousel. Left, on ink: the kind (AI tools, Creative, Web systems, Market research, Content) and the project's name, which is the card's heading and link. Right, on deep green: one square picture of real output, or of facts already on the project page, drawn large enough to read on a phone. No logs, tiny screens, scores, dates or logos. The name and kind are live text, the picture is `cover-<project>-<en|zh>.webp`. Kinds are in `content/covers.json`; the pictures come from `scripts/covers/panels.html` and `node scripts/covers/render.mjs`, which also makes the share pictures.
- **Project card:** the cover, then status, one sentence on what the project does, and one result that can be checked. The three never repeat each other. At most 42 Chinese characters or 20 English words for the sentence.
- **Skill card:** name, purpose, source, verification, category, grade. Details open in place.
- **Status:** a symbol and a word, so colour is never the only signal.
- **Buttons:** one solid and one outlined at most in a group. At least 44 px high; on a phone this holds for every button, filter and menu. `node tests/browser/measure.mjs` lists the ones that are lower.
- **Robot:** XL-01 stands in the bottom-right corner, so the last line of a page stops short of it on wide screens. On a phone it waits at the edge, inside the page's margin, and comes out to greet on the first visit or when tapped.
- **Project summary:** every project page starts with the same block under the title: the problem, three measured numbers, who did what, the limits and the scores. Texts are in `content/summaries.json`; numbers must already be recorded on the project page or its scorecard.
- **Result tables:** on a phone each row becomes a card with the column names inside, so nothing hides at the side.
- **Icons:** one line style, from `icons.svg`. Decorative icons are hidden from screen readers.
- **Pictures:** 1200 × 750 WebP, with a description of what the output shows. No stock or generated art.

## Layout

The content is at most 74 rem wide. Columns collapse to one below 50 rem, and the menu scrolls sideways on a phone. Pages are checked at 1280, 768, 375 and 320 px.

## Motion

On tool pages, only a slight zoom on project pictures. It stops when the reader asks for reduced motion.

## Two modes

The overview is the only **showcase** page (`body.showcase`, `showcase.css`, `showcase.js`). Every other page is a **workbench** page and loads neither file.

| | Showcase (overview) | Workbench (all other pages) |
|---|---|---|
| Purpose | Show what XLWave Labs is, in one scroll | Find, filter, read and copy |
| Theme | Always dark; the theme switch is hidden | Light or dark, as the reader chooses |
| Background | A WebGL sky that re-tiles between sections: mosaic (hero, end), prism (projects), silk (evidence). A painted CSS grid without WebGL | Flat role colours |
| Display type | The name in the hero and the headline numbers use the 5 × 7 pixel face from `scripts/pixel.py` (English letters and digits only), built as SVG at build time. Section headings use Space Grotesk, or the system face in Chinese | Space Grotesk |
| Surfaces | Glass cards: blur, a 1 px light edge, a pointer spotlight and a slight tilt. Shadows allowed here only | No shadows |
| Motion | Pixels assemble, step aside from the pointer and scatter on scroll; cards rise in; the task box types examples. All of it stops with reduced motion, and the sky is drawn once | Hover and focus states only |

Workbench parts, used on the skills and projects pages: a sticky bar (title, live count, search with `/`, chosen filters as removable chips, sort, layout); a filter column whose counts show what each choice would leave; a compact list grouped by source; a details drawer beside the list (a sheet on a phone, closed with Escape). Filters and search are kept in the address (`?q=`, `source`, `status`, `category`, `sort`, `cap`), so a view can be shared. Projects switch between cards and a compare table.

One project page has its own opening stage: the 3D character project (`STUDIO` in `site_pages.py`, `studio.css`, `studio.js`). It keeps the site colours: brand ink ground with a dot grid and a deep green glow, the project name as a tall green background word ("3D角色创立" / "3D CHARACTER") whose letters stretch upward near the pointer, two die-cut owl stickers, the owl and the robot XL-01 side by side (24 cut-out turn frames each, in `character-turn-cut.webp` and `xl01-turn-cut.webp`; they turn toward the pointer and can be dragged or turned with the arrow keys), a label under each that leads to its section, pill links to the story sections, and a dotted XLWave signature (`pixel.dots`). Below the stage the page is the usual case layout. Reduced motion shows both standing still; they can still be turned. The page is about modelling the two characters. What XL-01 does on the site is a project of its own, with its own page and scorecard; under its title a dark band (`pet_card`, `try.css`) has buttons that work the real robot in the corner, through `data-xl01-act` and `data-xl01-ask` in `xl01.js`. `MERGED` in `common.py` can name a project that is told on another project's page, so that its old address forwards there; it is empty now.

The home page has the same layout in English and Chinese, on top of the showcase styles (`body.rd`, `redesign.css`, `redesign.js`; built by `overview`). It keeps the site's colours, fonts, header and footer. Its parts are the pixel title over drifting points and lines, a plain sentence on what the lab does with two buttons (projects, carbon research) (`#rd-net`, in place of the mosaic sky), a strip of scrolling words, the robot's stage (words left; right a large 3D robot, `nexbot.js`, that turns to the pointer and nods when clicked; a beam and a light that follows the pointer; phones get a picture; the model is NEXBOT by aximoris under CC BY 4.0, so the credit line must stay), a 3D project carousel with a status filter (one card in front, neighbours turned toward it, the front card's picture as a glow behind; arrows, dots, keys, drag or a tap on a side card; it moves on every 4.5 seconds until the reader takes over, never with reduced motion; without the script it is a plain row that scrolls sideways; the idea comes from the MIT-licensed 3D Coverflow Carousel by Divyansh Singh on 21st.dev, written again here without its code), a statement that stays in view beside four steps, a terminal that types the scoring code and then runs the command, over and over (with a pause button; it stops off the screen), a pass-line gauge and a dated evidence list. Every number, project and date is read from the public data when the site is built, the terminal types source code read from `scorecards.py`, and it shows only lines that the named command really prints; being code, it is in English on both pages. New class names there start with `rd-`, so they cannot collide with `styles.css`.

The search page (`search/`, `search.js`) uses the same bar, with one list for skills, projects and research. `scripts/site_search.py` cuts every page at its headings and writes `data/search.<lang>.json`; the browser ranks it with BM25, a question widened by `content/answers/words.txt`, and reciprocal rank fusion. The method comes from [qmd](https://github.com/tobi/qmd) (MIT); its code, its models and its vector search are not used. A star (`data-save` in the page, `saveButton` in `app.js`) saves a skill, project or result under `hub-saved` in the visitor's own browser; saved items do not move to another device. The *Saved* filter lists them, newest first. `node --test tests/search.test.mjs` checks the ranking on a built site.

The task box on the overview is a GET form to `skills/?q=…`; the skills page reads `q` into its search. An empty box sends the example on screen.

## Limits

- Pages are checked in Chrome only, not in Safari or Firefox.
- The overview has a dark theme only.
- Automatic checks cannot tell whether a new visitor finds the right page. That needs people.

## Share images

1200 × 630 PNG, under 150 KB: name at top left, kind, project title, one sentence, one measured result, and the project's cover picture at the right. `scripts/covers/render.mjs` makes them; run it again when a name, sentence or result changes.
