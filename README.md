# HUB360 Prototype

A clickable prototype of **HUB360** and the code version of **Volt**, the HUB360 design system.

- **Prototype app:** https://swildricksolar24.github.io/hub360-prototype/prototype/
- **Storybook (Volt components):** https://swildricksolar24.github.io/hub360-prototype/

Every push to `main` rebuilds both and publishes them to GitHub Pages.

## What's in it

| Part | What it is | Where |
| --- | --- | --- |
| Design tokens | Colors, spacing, radius, strokes and type from the Figma file, as CSS variables and W3C DTCG JSON. Light and dark themes; desktop and mobile type. | `design-system/tokens/` |
| Volt components | React components built from every component set on the Figma library pages, each with stories and a link to its Figma component. | `src/components/` |
| Storybook | Documents the tokens and components, with light and dark themes. | `.storybook/`, `src/docs/` |
| Prototype app | A desktop-only HUB360 app built on Volt: sign-in, the app shell, and the Inventory module. | `src/app/` |
| Design system notes | An inventory of every Figma component and an audit of the Figma system. | `design-system/components.md`, `design-system/AUDIT.md` |

The Figma sources are **__Design System - Base** (tokens and components) and **_Sign In / Shell** and **1. Inventory Management** (the app screens).

## The prototype app

Sign in with the demo account (the **Use demo account** button fills it in):

- **Email:** `tk-421@example.com`
- **Password:** `short0000`
- **Verification code** (password reset): `123456`

Everything is mocked and kept in memory, so a full page reload resets the data and signs you out. The app is built for desktop; below 1024px it asks for a wider window.

What you can try:

- **Sign in, sign up and password reset**, including a lockout after three failed sign-ins and a 30-minute idle timeout.
- **The app shell:** browser-style tabs, the Tier 1 / Tier 2 menus, search, notifications, chat and email, the account menu, and a light / dark theme switch.
- **Inventory:**
  - **Warehouses:** the list, Add Warehouse, uploads, and each warehouse's record (details, contacts, pick / pack, printers, locations, items, stock, history).
  - **Items:** the list (Overview and Stock, by warehouse or by item), and each part, assembly or kit record: Details, Build, Suppliers, Cost, Where Used, Stock (current levels and ordering), Files (with the File Viewer) and History.
  - **Orders:** Move and Adjustment orders.
- **The Helper** (the life preserver icon in the tab bar): switches for states the sample data doesn't show on its own, such as an empty list, a loading state or an error.

## Getting started

You need Node.js 24 (the version the deploy uses).

```bash
npm install
npm run dev          # the prototype app on http://localhost:5173
npm run storybook    # Storybook on http://localhost:6007
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the prototype app (Vite picks the next free port if 5173 is taken) |
| `npm run build` | Type check, then a production build of the app to `dist/` |
| `npm run storybook` | Runs Storybook on port 6007 |
| `npm run build-storybook` | A static Storybook build to `storybook-static/` |
| `npm run typecheck` | Type check only (`tsc --noEmit`) |
| `npm run build:tokens` | Regenerates the token files from `design-system/figma-export/variables.json` |

There are no unit tests. The type check runs before every deploy, and a failure stops it.

## How the project is organized

```
design-system/
  figma-export/variables.json  Snapshot of the Figma variables and styles (the input for the tokens)
  scripts/                     build-tokens.mjs (makes the token files), normalize-icons.mjs, figma-spec.js
  tokens/                      tokens.json and tokens.css (generated: don't edit by hand)
  components.md, AUDIT.md      The Figma component inventory and the design system audit
src/
  components/<Name>/           One Volt component: <Name>.tsx, <Name>.module.css, <Name>.stories.tsx
  design-system.md             How to use the tokens and components
  docs/                        Storybook docs pages (Foundations / Tokens)
  storybook/                   Story helpers (Figma links, state grids)
  app/                         The prototype app
    auth/                      The mock sign-in service and session
    pages/auth/                Sign in, sign up and password reset
    pages/app/                 Pages inside the shell (Dashboard, Inventory, Help, Account Settings)
    shell/                     Tabs, header, menus, footer and the Helper
    components/                App-level pieces: RecordPage (record header), AppModal, AppLink
```

The Inventory pages each have a written spec next to them: `WAREHOUSES.md`, `WAREHOUSE_RECORD.md`, `ITEMS.md` and `ORDERS.md` in `src/app/pages/app/inventory/`.

## Working on it

- **Figma is the source of truth.** Tokens flow one way: Figma → `variables.json` → `npm run build:tokens` → `tokens.json` + `tokens.css`. Change a token in Figma, re-export, then rebuild.
- **Use tokens, not raw values.** Components and pages style with CSS Modules and the variables in `tokens.css`; prefer the semantic tokens over the foundation colors. Read `src/design-system.md` before UI work.
- **Reuse Volt components** from `src/components/` before building something new.
- **Stories:** each component has a `Playground` story plus one story per Figma component set, linked to its Figma node.
- **Themes:** the `data-theme` attribute goes on `<html>`. Storybook's toolbar switches it.
- **Commit messages** start with a type: `feat:`, `fix:`, `docs:`, `refactor:`, `style:`, `test:` or `chore:` (for example `feat: add dark mode toggle`).

`CLAUDE.md` has the full conventions (routing, modals, notices, tables, record pages and the Helper).

## Deployment

`.github/workflows/storybook-pages.yml` runs on every push to `main`: it installs, type checks, builds Storybook and the prototype app (with `APP_BASE=/hub360-prototype/prototype/`), and publishes both to GitHub Pages. The app's `index.html` is also copied to `404.html`, so deep links load.
