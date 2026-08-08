# HexMayhem Design System
> Adapted from [Raycast DESIGN.md](https://github.com/VoltAgent/awesome-design-md/tree/main/design-md/raycast)
> Product fit: search-first command palette for ARAM: Mayhem recommendations during champ select.

## Why Raycast

Compared with PlayStation (marketing chapters), Spotify (pill-heavy music player), and NVIDIA (GPU marketing):

- **Raycast** matches our core interaction: type a champion → instantly get ranked Hextech + items
- Dark utility chrome, hairline borders, tight 8px radius (no rounded-full pills)
- Accent colors map cleanly to Hextech tiers: silver / gold / prismatic
- Avoids purple SaaS defaults

## Visual Theme

Near-black continuous canvas. UI recedes; champion icons and Hextech art carry color.
Command-palette style search is the hero. Dense, scannable recommendation lists for in-game use.

## Color Palette

| Token | Hex | Role |
|-------|-----|------|
| canvas | `#07080a` | Page background |
| surface | `#0d0d0d` | Panels |
| surface-elevated | `#121212` | Cards / rows |
| hairline | `#242728` | Borders |
| ink | `#f4f4f6` | Primary text |
| body | `#cdcdcd` | Secondary text |
| mute | `#9c9c9d` | Meta / labels |
| accent-blue | `#57c1ff` | Links, focus, brand signal |
| tier-silver | `#c0c7d1` | 白银海克斯 |
| tier-gold | `#ffc533` | 黄金海克斯 |
| tier-prism | `#d48cff` | 棱彩海克斯（克制使用） |
| accent-green | `#59d499` | Positive / win-rate up |
| accent-red | `#ff6161` | Negative |

## Typography

- Display / UI: **Sora** (expressive geometric; avoid Inter/Roboto/Arial)
- Mono stats: **IBM Plex Mono**
- Weights: 400 body, 500–600 headings
- Compact scanning sizes: 12–28px for app surfaces

## Components

- Search shell: elevated surface, 1px hairline, 10px radius, large input
- Champion row / augment row: flat interaction surfaces (border + hover lift), not decorative cards
- Tier chips: 6px radius, soft tint backgrounds
- Primary CTA: white text on `#57c1ff` or inverse white button, **8–10px radius** (never pill)
- No glow, no multi-layer shadows; elevation via surface ladder only

## Layout

1. Top brand bar: **HexMayhem** as the strongest signal
2. Centered search palette (first viewport focus)
3. Selected champion detail: Augments | Items sections, one job each
4. Dense lists, 8px spacing scale

## Motion

1. Search results fade/slide 120ms
2. Champion select cross-fade detail panel
3. Tier filter underline / accent transition

## Do / Don't

Do: keep brand name dominant; keep lists dense; use tier colors functionally.
Don't: purple gradients; cream/terracotta editorial; newspaper grids; rounded-full pill clusters; hero overlay badges.
