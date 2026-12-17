# Query Builder flow

The Hub 360 **Query Builder flow (v2 redesign)** from the Figma file "DB" ([Figma](https://www.figma.com/design/mGnZs7jlgChj7VYOQs93Ph/DB?node-id=11-768), file key `mGnZs7jlgChj7VYOQs93Ph`, section `11:768`): eight 1440×900 frames. It was built as its own project (`swildricksolar24/query-builder-prototype`, now archived) and moved into this app. The DB file supplies the layout, content and behaviour. **Where it differs from Volt's components or tokens, Volt wins.** The DB file's own v2 components (`10:768`) and the v1 flow (`4:2`, `3:2`) are not built; Volt components stand in for them.

## Screens and routes

| Code | Screen | Figma | Route | Tier 2 page |
| --- | --- | --- | --- | --- |
| 01 | Add the Orders menu | `11:769` | `/app/query-builder/navigation` | Navigation |
| 02 | Connect a database | `11:1191` | `/app/query-builder/data-sources/new` | Data Sources |
| 03 | Pick a table to model | `12:1043` | `/app/query-builder/data-sources/solartopps` | Data Sources |
| 04 | Set data rules & validate | `12:1539` | `/app/query-builder/data-models/order-list` | Data Models |
| 05 | Build the query | `15:1361` | `/app/query-builder/query` | Query Builder |
| 06 | Publish the report (05 + panel `16:1995`) | `16:1518` | `/app/query-builder/query/publish` | Query Builder |
| 07 | Live Orders table | `19:1681` | `/app/query-builder/orders` | Orders |
| 08 | Order detail drawer (07 + drawer `19:2410`) | `19:2146` | `/app/query-builder/orders/:orderId` | Orders |

The flow is kept in **its own section**: one Tier 1 item, **Query Builder** (`shell/navigation.ts`), whose Tier 2 pages are the flow's steps in order, and every route starts with `/app/query-builder/`. The Tier 1 button lands on Navigation (01). `/app/query-builder/data-sources` and `/app/query-builder/data-models` open 02 and 04. The DB sidebar's own groups (Workspace › Orders, Build › Navigation, Data & Analytics › …) only show in the screens' Figma breadcrumbs. Its other items (Workspace › Dashboard, Build › Views and Forms, Data & Analytics › Reports) aren't built. The Orders page is the report this flow publishes, not Inventory's Orders (`/app/inventory/orders`). Keep new Query Builder pages inside this section.

## Files

- `QueryBuilderLayout.tsx`: the layout route for all eight screens (in `App.tsx`). It holds the flow's shared prototype data, its toasts and its **Helper** group: hub360's Helper panel (life preserver icon in the tab bar) lists the eight screens, Previous / Next Screen, the current screen's fill-ins and "Reset Query Builder Data".
- `frame/QbFrame.tsx`: what each screen renders inside hub360's AppShell: the DB TopBar's breadcrumb bar (Breadcrumb plus a "Production" Status) over the page, edge to edge in the content area. Props: `breadcrumb`, `crumbPaths`, `overlay` (`active` is kept for reference; the shell's menus show where you are). It sets the browser title from the last crumb.
- `frame/Page.tsx`: `<Page>` (page padding and gaps) and `<PageHeader title status subtitle actions>`. `frame/SidePanel.tsx`: the 560px right panel over Volt's Overlay, used by 06 and 08.
- `screens/<code>-<slug>.tsx` + `.module.css`: one per frame, lazy-loaded. 06 renders 05 (`BuildTheQueryScreen`) with its panel as `overlay`; 08 renders 07 with the drawer.
- `flow.ts`: the eight screens in order, with their paths and Figma nodes.
- `prototype/store.tsx`: `useFlowState(key, initial)`, state shared by the screens and kept in sessionStorage (`qb-prototype`; keys start with the screen code, e.g. `05.query`), and `useFillIns(owner, items)` for the Helper's fill-ins. `prototype/toast.tsx`: `showToast(title, { type, body })` with Volt's Toast.
- `query/engine.ts`: the query model behind 05 (models on the canvas, joins, fields, filters, sort, row limit). It runs queries in memory over the sample rows and writes the SQL.
- `data/`: `queryModels.ts` (sources, models, relationships and seeded rows: 1,445 orders, 400 sites, 60 vendors; the Figma rows verbatim), `sourceTables.ts` (03's 52 tables), `orders.ts` (07 and 08's orders and drawer details).

The screens were designed with a phone view (below 900px, `PHONE_QUERY` in `QbFrame.tsx`). This app is desktop only (NarrowScreenModal under 1024px), so only the 06 panel and 08 drawer's compact footers still matter.

## Components added for this flow

Built in Volt's style (CSS Modules on Volt tokens, composing Volt components where possible) in `src/components/`, each with stories titled `Query Builder/<Name>` linked to its DB node with `figma(node, name, 'db')`.

| Component | Figma DB | What it is |
| --- | --- | --- |
| Pipeline | `10:1430` | The five-step Query Builder progress bar (Connect source → Live in app). |
| ModelCard | `15:1603` | A model on the 05 canvas: a draggable header with selected/total count, then Checkbox rows per field, with the join key marked. |
| FilterEditor | `15:1825` | 05's inline filter form: Field, Condition and Value as Dropdowns or a TextInput, then Cancel and Add / Update. |
| MenuTreeRow | `11:920` | One draggable row of 01's App menu tree: a drag handle (or lock), an icon, a label over its path, a New / Hidden Tag and a ••• IconButton with a ContextMenu. ListBox options can't hold a handle or a command menu. |
| StepList | `12:1697` | 04's vertical list of six model steps with subtitles (done / current / to do). Timeline is horizontal and JumpLinks a single row. |
| StatusTimeline | `19:2441` | 08's vertical status timeline: a coloured dot per event on a gray rail, a bold title over its "when · who" line. Timeline runs left to right only. |

Volt gaps the screens work around (candidates for Volt itself):
- Status has only an orange or gray dot and Tag only teal, so coloured statuses (Approved, Pending, Ready, Healthy, Live…) use Badge pills; gray statuses use the black Badge.
- No key icon. Timeline is horizontal only. TextInput and Dropdown have no hint prop, so the DB file's hints are separate small lines.

## Screen 05 behaviour (the query builder)

- **Data models:** search, expand or collapse sources. Click a model or drag it onto the canvas to add it; click one already in the query to remove it. Only Solartopps (Test) models have sample data. A query takes up to 3 models, and a new model must share a key with one on the canvas (order_list.site_id ↔ site_master.id; vendor_list.site_id ↔ site_master.id / order_list.site_id).
- **Canvas:** drag cards by their header and tick fields. The join line follows the key rows; click the join Chip to cycle Inner / Left / Right / Full. The × on a card removes it. The Visual / SQL ButtonGroup shows the generated SQL.
- **Query settings:** field Tags (first 8, then "+N"); filters as Chips (click to edit, × removes, "+ Add filter"); Sort and Row limit Dropdowns. Every edit marks the report Unsaved.
- **Running:** Run preview runs against the sample data (first 100 rows) in a DataTable; Run in background runs the full query and reports back. Tabs: Results / SQL / Run history.
- **Header actions:** "Open…" (ContextMenu) loads a saved query, "+ New query" starts a blank one, "Save report" saves and opens 06.
- **Layout:** below 1600px, Query settings moves under Data models so the canvas has room.
- **Starting state:** 05 opens in the Figma state; the Helper's fill-ins load the sample queries. Forms elsewhere start blank and fill from the Helper.
