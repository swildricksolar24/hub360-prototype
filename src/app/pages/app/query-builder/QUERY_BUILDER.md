# Query Builder flow

The Hub 360 **Query Builder flow (v2 redesign)** from the Figma file "DB" ([Figma](https://www.figma.com/design/mGnZs7jlgChj7VYOQs93Ph/DB?node-id=11-768), file key `mGnZs7jlgChj7VYOQs93Ph`, section `11:768`): eight 1440×900 frames. It was built as its own project (`swildricksolar24/query-builder-prototype`, now archived) and moved into this app. The DB file supplies the layout, content and behaviour. **Where it differs from Volt's components or tokens, Volt wins.** The DB file's own v2 components (`10:768`) and the v1 flow (`4:2`, `3:2`) are not built; Volt components stand in for them.

## Screens and routes

| Code | Screen | Figma | Route | Tier 2 page |
| --- | --- | --- | --- | --- |
| 01 | Add the Orders menu | `11:769` | `/app/query-builder/navigation` | Navigation |
| 02 | Connect a database | `11:1191` | `/app/query-builder/data-sources/new` | Data Sources |
| 03 | Pick a table to model | `12:1043` | `/app/query-builder/data-models/tables` | Data Models |
| 04 | Set data rules & validate | `12:1539` | `/app/query-builder/data-models/order-list` | Data Models |
| 05 | Build the query | `15:1361` | `/app/query-builder/query` | Query Builder |
| 06 | Publish the report (05 + dialog; Figma draws a side panel, `16:1995`) | `16:1518` | `/app/query-builder/query/publish` | Query Builder |
| 07 | Live Orders table | `19:1681` | `/app/query-builder/orders` | Orders |
| 08 | Order detail drawer (07 + drawer `19:2410`) | `19:2146` | `/app/query-builder/orders/:orderId` | Orders |

The flow is kept in **its own section**: one Tier 1 item, **Query Builder** (`shell/navigation.ts`), and every route starts with `/app/query-builder/`. Its Tier 2 menu is the one the Data Sources frames draw (`38:3456`): **Data Sources** (the page below; the Tier 1 button lands on it), **Data Models** (every schema, below; 03 and 04 open under it), **Query Builder** (05), **Reports** (the published reports, below), and **Query History**, which isn't designed yet and opens the generic placeholder. **New Query** (below) comes last; it isn't in the Figma menu. Those frames also have a **Developer** item in Tier 1, above Query Builder; it's left out until there's a plan for it. Navigation (01) and Orders (07) are hidden Tier 2 pages (`hidden: true`): out of the menu and search, but their routes and tab labels work. New Query also opens from the Helper's **New Query** button, in a new app tab. The DB sidebar's own groups (Workspace › Orders, Build › Navigation, Data & Analytics › …) only show in the screens' Figma breadcrumbs. Its other items (Workspace › Dashboard, Build › Views and Forms) aren't built. The Orders page is the report this flow publishes, not Inventory's Orders (`/app/inventory/orders`). Keep new Query Builder pages inside this section.

## New Query (the flow from scratch)

**New Query** (`/app/query-builder/new`, the last Tier 2 page; also in the Helper) runs the same eight screens in build order from an empty workspace, with a floating guide card. It's a separate run: its data is kept apart from the walkthrough above, so the Figma pages keep their sample state.

| Step | Screen | Route | Ticked when |
| --- | --- | --- | --- |
| 1 Choose a database | 00, then 02 for a new one | `/app/query-builder/new/start`, `/new/connect` | An existing database is used, or a new one passes its test and is saved |
| 2 Pick a table | 03 | `/app/query-builder/new/table` | Create model |
| 3 Set data rules | 04 | `/app/query-builder/new/model` | Publish model |
| 4 Build the query | 05 | `/app/query-builder/new/query` | Save report |
| 5 Publish the report | 06 | `/app/query-builder/new/publish` | Publish |
| 6 Add it to the menu | 01 | `/app/query-builder/new/menu` | Save an item that opens the report |
| 7 Open the live report | 07 | `/app/query-builder/new/report` | The report opens |
| 8 Open a record | 08 | `/app/query-builder/new/report/:rowId` | A row's View opens it |

- `/app/query-builder/new` carries on at the first step not done (the live report once it's published), so a new query opens on **Choose a database** (`screens/00-choose-a-database.tsx`, not a Figma frame; built from 02's parts). It offers two ways in: **Connect a new database** opens 02's form (Cancel there comes back), and **Use an existing database** lists the connections Hub 360 already has (`data/connections.ts`, Figma 02's "Already connected"; HRMS Test DB is off, as the prototype has no tables for it) plus the user's own once it's saved. Using one goes straight to Pick a table. In New Query, 02's "Already connected" list uses the one clicked the same way.
- **Empty starts:** 02's form starts blank (TLS required; the port comes with the database type); 03 shows only the chosen database's schemas (the ones ticked on 02 for a new one), with nothing checked; 05 opens a blank "Untitled query" whose Data models list holds only the user's connection, and only once step 3 is done ("Open…" is hidden); 06 has nothing to publish until a query is saved; 01's menu has no Orders item and its Opens list offers the published report. A page reached before its step shows a "Not yet" card linking back (`frame/NotYet.tsx`).
- **The report** (07, `screens/07-published-report.tsx`) is the user's: titled with the report name, at `/reports/<slug>`, showing the columns, filters and sort chosen in 05, with search, sort, paging and Export CSV. Its record drawer (08) lists every chosen field, with previous / next.
- **The guide card** (`guide/QueryGuide.tsx`), modelled on HouseCue's DemoTools: "Step N of 8 · title" with a one-line hint, Back / Next step (Next is highlighted once the step is done; skipping is allowed), a progress bar and the eight steps as a clickable checklist, "Fill in this page" (the page's Helper fill-ins), "Try a state" switches, and Start over (clears the run, turns the switches off, back to step 1). Drag it by its header; × closes it to a small tab on the left edge. Open / closed and position are kept for the browser session (`qb-guide-open`, `qb-guide-pos`). Like HouseCue's, it sits over the left nav; close or drag it to reach Tier 1 / Tier 2.
- **Switches:** Connection fails (`query-builder.connectionFails`: 02's host check times out; the guide offers it on 02's form only) and Page loading (`query-builder.loading`: 03, 05's results, 07 and the report show their loading skeletons). They're Helper flags, so the walkthrough's Helper shows them too.
- The life preserver Helper still works here: it lists the New Query steps, fill-ins, switches and Start Over.

## Add a database (Helper shortcuts)

The Helper's first group on every Query Builder page (`data-sources/DatabaseShortcuts.tsx`), so a database can be added without typing its details. A database that's already there shows a check.

- **Walkthrough pages:** Solartopps (Test), SolarTopps DB, HRMS Test DB, Reporting warehouse and Solarsoft (dev). One press adds it to Data Sources as Healthy (no test runs) and opens that page with it selected; pressing it again only selects it. **Enter My Own Details** opens the empty Add database connection dialog.
- **New Query:** the same ones except HRMS Test DB, which has no sample tables. One press uses that database, ticks step 1 and goes on to Pick a table. **Enter My Own Details** opens 02's form, which keeps the last new connection (Reporting warehouse or Solarsoft too).
- **Bad Connection** (both runs): Legacy ERP, whose server can't do TLS while the connection requires it. On the walkthrough pages it's added to Data Sources as "Can't connect", as a connection that has stopped working; in New Query it fills in 02's form and tests it. Changing TLS mode to preferred (or none) fixes it.

## Connect a database first

With no connected database, the **Data Models** (its first page, 04) and **Query Builder** (05, 06) pages show a "Connect a database first" card with a button to Data Sources, instead of Figma's sample data (`frame/NeedsDatabase.tsx`, a layout route in `App.tsx`; not a Figma frame). 

**In the side menu**, Data Models, Query Builder, Reports and Query History are disabled until then, with the tooltip "Connect a database first" (`needsDatabase` in `shell/navigation.ts`, `useNoDatabaseYet` in `data-sources/sources.ts`). Data Sources and New Query stay on: both are where a database gets connected. A database connected or picked in New Query is added to Data Sources too (`useConnectDatabase` in `data-sources/sources.ts`), so it turns the others on; the rest of New Query's data stays its own. One removed from Data Sources later stays removed, and New Query's Start over leaves it in the list. A draft doesn't turn them on; a database that has stopped connecting keeps them on, since models and queries may be built on it. The page that's open is never disabled. The card is for arriving another way: a link, the header search, or a tab that's already open.

- Only what Data Sources lists counts, and only once it's Healthy (a database connected on the walkthrough's 02 isn't in that list; New Query's are). With only drafts, the card says to test one; when one has stopped connecting, it says "Your database can't connect" and to fix it.
- The Helper's numbered screens (01–08, Previous, Next) still open with their sample data. That holds while moving through the flow, and ends when Data Models or Query Builder is opened from the side menu (store key `run.sampleScreens`).
- New Query isn't affected: choosing a database is its first step. Query History is still a placeholder. Reports is also on once there's a report to open.

## Reports

**Reports** (`/app/query-builder/reports`, `screens/ReportsPage.tsx`; not a Figma frame) lists every published report: its name, query, who can see it and when it was published. Until there is one, it says so, with a button to Query Builder.

- Publishing on 06 adds the report to the list (`prototype/reports.ts`) and opens it at `/reports/<id>` in its own app tab, under its name, with Reports selected in the side menu. The tab it was published from goes back to the query (`returnTab` in `AppShell`). Publishing under the same name again updates that report; another name adds one.
- The report is 07's page, and a row opens 08's drawer at `/reports/<id>/<order>`. Its table is still Figma's sample orders, whatever the query.
- A row or the report's name opens it. Its ••• menu has View and Delete.
- **Delete** (not in Figma): from that menu, or the red Delete on its own page (also New Query's report; not Figma's sample Orders). `DeleteReportModal` asks first and names who loses access. The query stays, so the report can be published again. Deleting from a report's page goes back to Reports, and any other app tab showing that report closes. Deleting New Query's report opens its Publish, live report and record steps again; a menu item made for it stays.
- `/orders` and `/orders/:id` stay as Figma's sample frames (the Helper's 07 and 08).
- New Query's report is listed too, and opens in New Query (`/new/report`). Start over takes it off the list. New Query still goes on to its menu step after publishing.
- 06's "Where it appears" has no pin toggle (Figma has one): every report is in Reports.

## Data Sources page

Tier 2 **Data Sources** (`/app/query-builder/data-sources`, `data-sources/DataSourcesPage.tsx`) is the Volt redesign of the live app's Data Sources page. It's drawn in the DB file on the page "Volt redesign · Data Sources" (`38:3456`). It isn't one of the eight frames, so the Helper lists it after New Query and before 01. It belongs to the walkthrough run; New Query still connects a new database on 02.

It's laid out as the frames, but fills the content area's width (Figma: a centered 1220px column; Data Models does the same): the Tier 3 header (a one-level breadcrumb, icon (45px, not Figma's 65px, in the same 98px circle; 32px around the header and 16px between its parts, more than Figma's, with the labels 4px under the title, not 10px), title, Platform Workspace chip and the two reporting labels; no back button, actions or sub menu) and, 12px below it, the two cards filling the rest of the height.

| Figma frame | In the prototype |
| --- | --- |
| Data Sources · No connections (`41:3001`) | The page starts here, as the frames' story does: the empty state ("Connect your first data source") and "No connections yet" in the list. The Helper's fill-in **Add the connected databases (Solartopps, HRMS)** adds the three from `data/connections.ts`. |
| Add database connection (`47:3263`) | `AddConnectionModal` on `AppModal`, simpler than the frame (see "Six fields, then the schemas"). Connection: name, type, host, database, with port and TLS mode under **Advanced**. Sign-in: username, password. Then Save as draft / Cancel / Test connection. The frame's info message is left out: the schemas step and the draft's "Not tested yet" notice say the same. It opens on PostgreSQL, port 5432 and TLS required, with Figma's placeholders. The password has the show / hide eye (the sign-in screens' `PasswordField`). The Helper, which opens over the dialog from the same icon, fills in Figma's connection (Reporting warehouse, db.example.com:5432, analytics, report_reader, schema reporting with 12 tables), Solarsoft (dev), or one of the failing samples (see "When a test fails"). |
| 1 · Save and test: testing (`52:2633`) | The form gives way to "Checking … at host:port", a progress bar and the four checks as Figma's "Test Check" tiles (`49:2513`): an icon (an empty ring until it runs; Figma's gray square behind it is left out), the check's name, Figma's detail line ("db.example.com:5432 answered", "Signed in as report_reader", "Found 7 schemas") and its pill. Save as draft hides and the button reads Testing…. |
| 3 · Save and test: failed (`52:2772`) | Back to the form with what was typed, an error message saying what to do and the field at fault in its error state (see "When a test fails"). |
| 2 · Save and test: passed (`52:2916`) | The dialog moves on to **Which schemas can Hub 360 use?** (not in Figma). Save connection closes it, the Toast "Connected to …" comes down and the connection is selected as Healthy. |
| 4 · Saved as draft (`52:3267`) | Toast "Saved “…” as a draft". The connection shows Draft with a "Not tested yet" notice at the bottom, below the schemas table (Figma has it under the name), Edit, Test connection and a red **Delete draft** (not in Figma: a draft couldn't be removed). |
| 5 · Database added (`52:3601`) | The selected connection's details: engine and host, when it was last tested, Test again / Edit / a red **Disconnect** button, which asks first, then takes the connection off the list (Figma has a ••• menu there, with Remove connection as its only action), its facts, the allowed schemas table and **Go to Data Models**. Each schema of a healthy connection has a **View schema** button (not in Figma) that opens Data Models' table list (03) on that schema. |

- **Six fields, then the schemas** (a change from the frames, in the dialog and on 02; the frames still show all nine fields):
  - The forms ask only for what the user alone knows: name, type, host, database, username, password.
  - **Advanced** (`AdvancedFields`, closed) holds Port and TLS mode, already filled in, with what's set beside the button ("Port 5432, TLS required"). The port follows the database type unless the user typed their own (`portForType`). It opens by itself when one of the two needs fixing.
  - Schemas can't be known before connecting, so they're picked once the test passes, from what it found (`SchemaPicker`, `schemasFound()`): a second step in the dialog (Back returns to the form), section 4 on 02. At least one is needed to save.
  - **Test connection** is off until every required field is filled in, in both forms.
- **When a test fails** (`Failure` in `connectionTest.tsx`; the dialog and 02 show the same message and mark the same field). Nothing is saved, and editing any field clears the error:

  | Reason | Field marked | How to see it |
  | --- | --- | --- |
  | Host didn't answer | Host (Advanced opens too: a wrong port does the same) | The Helper's **Connection fails** switch |
  | Wrong username or password | Password | Fill-in "… with a wrong password" |
  | Server doesn't support TLS | TLS mode, under Advanced | Fill-in "… to a server without TLS", or **Bad Connection** |
  | No such database | Database name | Fill-in "… with a wrong database name" |

- **A connection that stops working** (not in Figma): when a saved one fails a test with the details it was saved with, it turns from Healthy to a red "Can't connect" (status `failed`), with the reason, Edit as the main action, and no "Next" card. It no longer counts as a connected database. A draft that fails stays a draft and shows the reason in place of "Not tested yet". Passing a test clears it.
- **Behaviour:**
  - The connections are kept in the run's prototype data (`ds.connections`, `ds.selected`); Reset Query Builder Data clears them.
  - Filter connections searches name, host and database.
  - Test again and Test connection reopen the dialog and run the test. Test again closes it on a pass, as the schemas are already picked. Edit reopens it as it was saved, and its schemas can be changed after the test.
  - The header labels always say "Reporting enabled", as every frame does (the empty one too).
- **Go to Data Models** opens Pick a table (03). For Solartopps (Test) the walkthrough keeps its Figma data. For any other connection, 03 onward read that connection (`ds.modeling`, in `useSource()`). The walkthrough's "Choose a database" links (03's breadcrumb and Pipeline) come back here.
- **The test** is the one 02 runs (`data-sources/connectionTest.tsx`: fields, sample values, the four checks, `useConnectionTest()` and `CheckList`). So the Helper's Connection fails switch works in both. 02 keeps its compact check list (`CheckList` without `tiles`) and its own sample (Solarsoft dev).
- **Differences from Figma:**
  - Draft uses the black Badge: Figma's gray Status Pill is a proposal and isn't in the code.
  - Write access ends as an amber "Read only" check. Figma's check row has no state for it.
  - The list card keeps a "+" beside Refresh, so a connection can be added when the list isn't empty (the frames only add from the empty state).
  - The Figma page's "Help Menu" component isn't used: no frame places it on the page.
- **Shared parts added for it:** RecordPage's `hideSubMenu` (Figma Tier 3 with its Sub Menu off, for a page with a single section) and `hideBack` (no back button, for a section's own page).
- **Leaving the page:** connecting on 02 clears the Data Sources choice, so 03 goes back to the Figma data.

## Files

- `QueryBuilderLayout.tsx`: the layout route for both runs (`<QueryBuilderLayout run="walkthrough" | "new-query">` in `App.tsx`, keyed so switching remounts). It holds the run's prototype data, its toasts and its **Helper** group: hub360's Helper panel (life preserver icon in the tab bar) starts with the Add a database shortcuts, then has the **New Query** button (opens New Query in a new app tab), Data Sources and the eight screens, Previous / Next Screen, the current screen's fill-ins, the switches and "Reset Query Builder Data" (in New Query: its steps and Start Over). The New Query run also renders the guide card. Opening a new screen scrolls the page to the top.
- `frame/QbFrame.tsx`: what each screen renders inside hub360's AppShell: the DB TopBar's breadcrumb bar (Breadcrumb plus a "Production" Status) over the page, edge to edge in the content area. Props: `breadcrumb`, `crumbPaths`, `overlay` (`active` is kept for reference; the shell's menus show where you are). It sets the browser title from the last crumb.
- `frame/Page.tsx`: `<Page>` (page padding and gaps) and `<PageHeader title status subtitle actions>`. `frame/SidePanel.tsx`: the 560px right panel over Volt's Overlay, used by 08.
- `screens/<code>-<slug>.tsx` + `.module.css`: one per frame, lazy-loaded. 06 renders 05 (`BuildTheQueryScreen`) with its Publish report dialog (`AppModal`, in two columns so it fits a laptop's window without scrolling; Figma's numbered steps are gone, and its three audience buttons are RadioButtons) as `overlay`; 08 renders 07 with the drawer.
- `flow.ts`: the eight screens in order, with their paths and Figma nodes; `newQueryFlow`, the New Query steps (id, screen, path, title, hint).
- `prototype/run.tsx`: which run a screen is in. `useRun()` gives `fresh` (New Query) and `to(code)`, a screen's path in this run; `useDoneSteps()` / `useMarkDone()` keep the guide's ticks (store key `run.done`); `useSource()` is the connection the screens read (the Figma one in the walkthrough; in New Query the existing one chosen, or the user's from 02); `useChooseSource()` sets it and ticks step 1 (store keys `run.existing`, `run.ownConnected`); `reportPathFor(name)`.
- `data/connections.ts`: the databases already connected (02's "Already connected" list, New Query's existing choice and the Data Sources page's Helper fill-in).
- `data-sources/`: the Data Sources page (`DataSourcesPage.tsx`, `ConnectionDetail.tsx`, `AddConnectionModal.tsx`, `DataSources.module.css`), its connections (`sources.ts`), the Helper's Add a database shortcuts (`DatabaseShortcuts.tsx`) and the parts shared with 02: the connection test (`connectionTest.tsx`, `ConnectionTest.module.css`), and Advanced and the schema tiles (`ConnectionFields.tsx`, `.module.css`).
- `guide/QueryGuide.tsx` + `.module.css`: the New Query guide card. `frame/NotYet.tsx`: the "do the earlier step first" card. `frame/NeedsDatabase.tsx`: the walkthrough's "Connect a database first".
- `screens/07-published-report.tsx`: the New Query run's report (07) and record drawer (08).
- `prototype/store.tsx`: `useFlowState(key, initial)`, state shared by the screens and kept in sessionStorage (`qb-prototype` for the walkthrough, `qb-new-query` for New Query; keys start with the screen code, e.g. `05.query`; `patch()` updates a key, `reset()` clears the run), and `useFillIns(owner, items)` for the Helper's fill-ins. `prototype/toast.tsx`: `showToast(title, { type, body })` with Volt's Toast.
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
| StepList | `12:1697` | Figma 04's vertical list of six model steps with subtitles (done / current / to do). No longer used: 04 has Volt's Timeline on top instead. |
| StatusTimeline | `19:2441` | 08's vertical status timeline: a coloured dot per event on a gray rail, a bold title over its "when · who" line. Timeline runs left to right only. |

Volt gaps the screens work around (candidates for Volt itself):
- Status has only an orange or gray dot and Tag only teal, so coloured statuses (Approved, Pending, Ready, Healthy, Live…) use Badge pills; gray statuses use the black Badge.
- No key icon. Timeline is horizontal only. TextInput and Dropdown have no hint prop, so the DB file's hints are separate small lines.

## Data Models: the first page

**Data Models** (`/app/query-builder/data-models`, `screens/DataModelsPage.tsx`; not a Figma frame, Figma's menu item opens on 04) lists every schema of every Healthy connection: its name, database and number of tables. The header is the Tier 3 card Data Sources has (`screens/DataModelsFrame.tsx`), with how many databases, schemas and tables there are, and the model's state; "Connect a database first" shows under the same header. The columns sort. A row, or its **View schema** button, opens that connection's tables (03) on that schema. A connection that has stopped connecting is named under the list instead, since its schemas can't be read; drafts aren't mentioned.

Once **Create model** has been used, the Order list model sits above the list, as a Draft or Published, with **Open model** (04). It keeps the database it was made from (`04.source`), whatever is opened on 03 later. Creating it again from another database makes it a draft of that one. 03 and 04 have a compact header card (`DataModelsFrame`) instead of Figma's breadcrumb bar and plain title, less than half the first page's height so the step starts higher up: a small icon, the breadcrumb, the database's or model's name and status, its facts, and at the right the page's buttons (Refresh schema and Connection settings; Save draft and Publish model). In a narrow window the buttons go on a line of their own. The Pipeline sits under it. Before those buttons is a **Back to data models** button (in New Query, 04's is **Back to tables** and 03 has none), and the breadcrumbs lead back here too.

## Screen 03: a connection's tables

03 opens from Data Models, or from Data Sources (Go to Data Models, or a schema's View schema), and sits under **Data Models** in the side menu; `/data-sources/solartopps`, where it used to be, redirects there. It shows the connection's own schemas. `SchemaSwitch` lists them as buttons, or as a dropdown when there are more than three or the window is under 1280px wide (also in 04's Change table dialog). Each row's **Create model** / **Open model** is an outlined button (Figma: a text link). Under 1280px the detail panel goes below the table so the button fits; from there to 1365px the table leaves out Fields, which the panel shows.

Every schema a connection can have has sample tables (`data/sourceTables.ts`), as many as Data Sources says; only orders_mgmt's first eight are Figma's. Only order_list can be modeled. It's in orders_mgmt and, so Reporting warehouse can be modeled too, in reporting. A connection with neither also shows orders_mgmt, so the flow can go on.

## Screen 04: the steps

The six model steps run across the top, on a card under the page's title: Volt's **Timeline** with `onStep`, so each one can be clicked. Figma has them in a vertical list on the left, with a line of detail each. The step's panel takes the freed width, beside the summary and validation (under the panel, side by side, below 1200px). The panel's Back and Continue go to the previous and next step; the first step has no Back, and the last one's button is Go to Query Builder (05).

Figma only draws the Data rules step; the other five are ours. **Source** shows the table on its own bordered card: its name and what it holds, **Change table** beside them, then Connection, Schema, Rows and Fields two by two. Under it are the same three sample rows as Data rules and Review, to check it’s the right table. Change table opens the database's tables in a dialog (`screens/ChangeTableModal.tsx`) instead of leaving for 03; the prototype only models order_list, so the others are listed but disabled.

## Screen 05 behaviour (the query builder)

- **Layout:** ours, not Figma's three columns. The page reads in the order you work: **Data models** beside the **canvas**, then a full-width **filter bar** (Filters, Sort, Row limit), then full-width **results**. On a 1500 × 950 window everything above the results fits without scrolling. The model list is as tall as the canvas and scrolls. From 1399px down the list is slimmer.
- **Data models:** search, expand or collapse sources. Click a model or drag it onto the canvas to add it; click one already in the query to remove it. Only Solartopps (Test) models have sample data. A query takes up to 3 models, and a new model must share a key with one on the canvas (order_list.site_id ↔ site_master.id; vendor_list.site_id ↔ site_master.id / order_list.site_id).
- **Canvas:** drag cards by their header and tick fields. The join line follows the key rows; click the join Chip to cycle Inner / Left / Right / Full. The × on a card removes it. The Visual / SQL ButtonGroup shows the generated SQL.
- **Filter bar:** filters as Chips (click to edit, × removes, Add filter); the form opens as a row under them and scrolls into view. Sort and Row limit Dropdowns sit beside them. Every edit marks the report Unsaved. Figma's field Tags are gone: the ticks on the canvas and the results' columns show the same thing, and the line under the title counts them.
- **Running:** Run preview runs against the sample data (first 100 rows) in a DataTable, 10 a page, and scrolls to it; the headers sort those rows. After an edit the old rows dim and **Run again** shows beside them. Run in background runs the full query and reports back. Tabs: Results / Run history (the SQL is on the canvas's Visual / SQL switch only, with Copy SQL).
- **Header actions:** "Open…" (ContextMenu) loads a saved query, "New query" starts a blank one, "Save report" saves and opens 06.
- **Starting state:** 05 opens in the Figma state; the Helper's fill-ins load the sample queries. Forms elsewhere start blank and fill from the Helper.
