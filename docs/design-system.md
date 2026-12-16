# Design system

Values live in [`dashboard/assets/tokens.css`](../dashboard/assets/tokens.css). Pages use the role names, never a colour directly.

## Brand

Isaac AI Lab. Tagline: "Turning Ideas Into Intelligent Systems." Positioning: AI Automation, Business Intelligence, Project Management, and Applied AI Research.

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

- **Project card:** real output as the picture, status, name, one sentence, one measured result.
- **Skill card:** name, purpose, source, verification, category, grade. Details open in place.
- **Status:** a symbol and a word, so colour is never the only signal.
- **Buttons:** one solid and one outlined at most in a group. At least 44 px high.
- **Icons:** one line style, from `icons.svg`. Decorative icons are hidden from screen readers.
- **Pictures:** 1200 × 750 WebP, with a description of what the output shows. No stock or generated art.

## Layout

The content is at most 74 rem wide. Columns collapse to one below 50 rem, and the menu scrolls sideways on a phone. Pages are checked at 1280, 768, 375 and 320 px.

## Motion

Only a slight zoom on project pictures. It stops when the reader asks for reduced motion.

## Share images

1200 × 630 PNG, under 150 KB: name at top left, project title, one sentence, one measured result, and real output at the right.
