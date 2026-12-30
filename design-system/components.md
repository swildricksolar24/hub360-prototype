# Component Inventory — Design System Base

Imported from [Figma: __Design System - Base](https://www.figma.com/design/ieTXU4rFsUAmlEsF93zF5T/__Design-System---Base) on 2026-10-29.
Open any node with `https://www.figma.com/design/ieTXU4rFsUAmlEsF93zF5T/?node-id=<id with : replaced by ->`.

**199 component sets + 11 standalone components** on 84 pages, counted in the live file on Nov 4, 2026 (Toast and Drop Down Menu added Nov 2; the Data Table page Nov 3; Tile / KPI, the Cards sets and Tier 4 added to this inventory Nov 4; the Web Breadcrumb page deleted Nov 4; the Jump Links page, with Jump Link and Jump Links, added Nov 23; Menu Options / Divider added Nov 24). Ten of them sit on Testing and "not used" pages (Modal - Dialog* moved to one Nov 6).
A trailing `*` in a name is copied from Figma as-is (see the audit).

Legend: **Variants** = variant count · **Axes** = variant properties · **Props** = TEXT / BOOLEAN properties. Tile / KPI's `Icon` is the only INSTANCE_SWAP property in the file.

**In code:** every set below has a coded component in `src/components/`, except those under "Scaffolding, testing and unused", and `_Fake logo`. Several Figma sets usually map to one component with props. Each Storybook story names the Figma set it shows and links to it. `src/design-system.md` lists the components by Storybook group.

Sections follow the Figma file (regrouped Nov 4, 2026; see `TAXONOMY-MAPPING.md`). Components on "not used" pages are listed under the group they would belong to.

State lists: ¹ Default, Hover, Press, Selected, Focus, Disabled · ² Default, Disabled, Error, Focus, Hover, Press · ³ Default, Hover, Press, Focus, Disabled, Error

## Foundations

| Page | Component | ID | Variants | Axes | Props |
|---|---|---|---|---|---|
| Logos* | Logo Icon | 1:141 | 1 | State | — |
| Logos* | Logo Full | 12:820 | 2 | State (Default 12:819, HUB360 3513:3714; HUB360 added Nov 12, 2026, coded as `logo-hub360`) | — |
| Logos* | Logo Texala | 79:1443 | 1 | State | — |
| Logos* | Logo Side | 678:371 | 2 | Brand (HUB 360, SS 360) | — |
| Logos* | Recaptcha | 543:1693 | 1 | State | — |
| Logos* | Equal Housing Lender* | 588:622 | 1 | State | — |
| Logos* | Face ID Symbol* | 593:1117 | 1 | State | — |
| Logos* | Google | 1902:3795 | 1 | State | — |
| Logos* | Microsoft | 1902:3803 | 1 | State | — |
| Logos* | _Fake logo | 866:5651 | 1 | State | — |
| Icon Library | Icon / Arrow | 23:137 | 4 | Direction | — |
| Icon Library | Icon / Chevron | 32:920 | 6 | Direction (+ Double Up/Down) | — |
| Icon Library | Icon / Last | 692:1076 | 4 | Direction | — |
| Icon Library | Icon / Material | 56:932 | 101 | Icon (Draft added Nov 4, 2026; Sort Ascending / Sort Descending added Nov 13, 2026: Sort with the arrow for the direction in Gray Fill/Strong and the other in Gray Fill/Disabled, coded as sort-ascending / sort-descending, the faded arrow on the token) | — |
| Colors | Block | 949:2217 | — | standalone | — |
| Arrows | Pointer | 774:1557 | 2 | Type (Straight, Elbow) | — |

## Primitives

| Page | Component | ID | Variants | Axes | Props |
|---|---|---|---|---|---|
| Avatar* | Large | 424:278 | 3 | Type (Default, Initial, Photo) | — |
| Avatar* | Medium | 429:13 | 3 | Type | — |
| Avatar* | Small | 429:22 | 3 | Type | — |
| Avatar* | Icon* | 1786:3173 | 3 | Size (Large, Medium, Small) | — |
| Badge | Round | 416:1806 | 5 | Color (Amber, Blue, Green, Red, Black) | Label |
| Badge | Pill | 416:1819 | 5 | Color | Label |
| Button Large | Clear /  Icon (was Base / Outline / Icon*) | 25:230 | 6 | State¹ | Label |
| Button Large | Clear / Base (was Base / Outline*) | 24:214 | 6 | State¹ | Label |
| Button Large | Solid / Gray / Icon (was Base / Primary / Icon) | 629:917 | 6 | State¹ | Label |
| Button Large | Solid / Gray / Base (was Base / Primary) | 629:933 | 6 | State¹ | Label |
| Button Large | Solid / Gray / Outline (added Nov 6, 2026; Button `variant="gray-outline"`) | 3368:236 | 6 | State¹ | — |
| Button Large | Solid / Teal / Base (was Brand / Teal / Primary*) | 1751:3499 | 6 | State¹ | — |
| Button Large | Solid / Teal / Icon (was Brand / Teal / Primary / Icon*) | 1751:3521 | 6 | State¹ | — |
| Button Large | Solid / Teal / Outline (added Nov 4, 2026, moved from Button Large Brand Nov 6; Button `variant="brand-outline"`) | 3234:4981 | 6 | State¹ | — |
| Button Large | Solid / Orange / Base (was Brand / Orange/ Primary*; Teal and Orange Base / Icon are built from Solid / Gray / Base / Icon since Nov 6, 2026) | 1751:3510 | 6 | State¹ | — |
| Button Large | Solid / Orange / Icon (was Brand / Orange/ Primary / Icon*) | 1751:3532 | 6 | State¹ | — |
| Button Large | Solid / Orange / Outline (added Nov 6, 2026; Button `variant="orange-outline"`) | 3368:249 | 6 | State¹ | — |
| Button Block* | Primary / Icon | 25:376 | 6 | State¹ | Label |
| Button Block* | Primary | 25:408 | 6 | State¹ | Label |
| Button Block* | Primary / Outline | 25:430 | 6 | State¹ | Label |
| Button Block* | Brand / Default* | 1751:3585 | 6 | State¹ | — |
| Button Block* | Brand / Icon* | 1751:3596 | 6 | State¹ | Label |
| Button Icon Large | Icon | 25:355 | 6 | State¹ | — |
| Button Icon Large | Brand | 2388:4991 | 6 | State¹ | — |
| Button Icon Large | Number | 692:1041 | 6 | State¹ | Label |
| Button Icon Small | Icon (Nov 23, 2026, was Button Icon Tiny; IconButton `size="small"`: 32px, 18px icon) | 3580:1325 | 6 | State (Default, Hover, Press, Focus, Disabled, Selected) | — |
| Button Medium* | Outline / Icon* | 401:347 | 6 | State¹ | Label |
| Button Medium* | Outline / Default | 401:363 | 6 | State¹ | Label |
| Button Medium* | Primary / Icon | 401:401 | 6 | State¹ | Label |
| Button Medium* | Primary / Default | 401:417 | 6 | State¹ | Label |
| Button Medium* | Brand / Default | 1751:3632 | 6 | State¹ | Label |
| Button Medium* | Brand / Small / Outline (Button `variant="brand-outline" size="medium"`) | 3290:6405 | 6 | State¹ | Label |
| Button Medium* | Solid / Red / Base (Button `variant="brand-red"`; Nov 12, 2026: rests on Error Strongest, Hover Error Stronger, Press / Selected add a 2px Gray Stroke/Weaker ring) | 3358:6168 | 6 | State¹ | Label |
| Button Medium* | Clear / Red (added Nov 9, 2026; Button `variant="red-outline"`) | 3392:197 | 6 | State¹ | Label |
| Button Medium* | Brand / Secondary* | 2548:3743 | 6 | State¹ | Label |
| Button Medium* | Brand / Secondary / Icon - Left* | 2734:1004 | 6 | State¹ | Label |
| Button Medium* | Brand / Secondary / Icon - Right* | 2734:1035 | 6 | State¹ | Label |
| Button Medium* | Brand / Default / Icon - Left* | 1751:3643 | 6 | State¹ | Label |
| Button Medium* | Brand / Default / Icon - Right* | 2392:572 | 6 | State¹ | Label |
| Button Small | Primary | 2193:6401 | 6 | State¹ | Label |
| Button Small | Text | 2193:6668 | 6 | State¹ | Label |
| Button Small | Primary / Tiny / Brand (Button `variant="brand" size="small"`) | 3298:407 | 6 | State¹ | Label |
| Chip* | Outline / Right Icon* | 342:5036 | 6 | State¹ | Label |
| Chip* | Outline / Left Icon* | 342:5005 | 6 | State¹ | Label |
| Chip* | Secondary / Right Icon | 342:4973 | 6 | State¹ | Label |
| Chip* | Secondary / Left Icon* | 342:4942 | 6 | State¹ | Label |
| Chip* | Default / Right Icon* | 318:4850 | 6 | State¹ | Label |
| Chip* | Default / Left Icon* | 318:4812 | 6 | State¹ | Label |
| Chip* | Small / Icon Left (was Tiny; Chip `size="small"`) | 2644:4046 | 6 | State¹ | Label |
| Chip* | Small / Icon Right (was Tiny; Chip `size="small"`) | 2673:5696 | 6 | State¹ | Label |
| Checkbox | Medium (was Default; Checkbox `size="medium"`) | 397:1330 | 6 | State² | Label, Show Checkmark |
| Checkbox | Medium - Icon* (was Default - Icon*) | 2499:4513 | 6 | State² | Label, Show Checkmark |
| Checkbox | Small | 363:5386 | 6 | State² | Label, Show Checkmark |
| Checkbox | Small - Icon | 2417:3224 | 6 | State² | Label, Show Checkmark |
| Hyperlink* | Large* | 209:3842 | 5 | State (Default, Disabled, Focus, Hover, Press) | Label |
| Hyperlink* | Medium | 195:3817 | 5 | State | Label |
| Hyperlink* | Small | 385:5469 | 5 | State | Label |
| Last Modified | Date | 2328:3773 | 1 | State | Label |
| Radio Button* | Default* | 397:1297 | 6 | State² | Label, Show Selected |
| Radio Button* | Hint* | 2330:3837 | 6 | State² | Label, Show Selected, Description |
| Tag | Base / Large (was Default*; Tag `variant="base" size="large"`; Default label Gray Text/Strong since Nov 24, 2026) | 318:4725 | 2 | State (Default, Selected) | Label |
| Tag | Base / Medium (was Base / Small, renamed Nov 24, 2026; Default label Gray Text/Strong) | 339:4909 | 2 | State (Default, Selected) | Label |
| Tag | Base / Small (was Base / Tiny, renamed Nov 24, 2026; Default label Gray Text/Strong) | 2610:6045 | 2 | State (Default, Selected) | Label |
| Tag | Outline / Large (was Outline*) | 339:4922 | 2 | State (Default, Selected) | Label |
| Tag | Outline / Medium (added Nov 2026, was Outline / Small) | 3404:2475 | 2 | State (Default, Selected) | Label |
| Tag | Outline / Small (added Nov 2026, was Outline / Tiny) | 3404:2482 | 2 | State (Default, Selected) | Label |
| Text Area | Default (Nov 24, 2026: value text Medium/Semi-Bold Gray Text/Weak, Bold in Error / Disabled, as the field drop-down) | 303:4524 | 6 | State² | Label, Placeholder, Error |
| Text Input - Label* | Default (Nov 24, 2026: value text Medium/Semi-Bold Gray Text/Weak, Bold in Error / Disabled, as the field drop-down) | 218:3960 | 7 | State² + Required | Label, Placeholder, Error |
| Text Input - Label* | Left Icon* (Nov 24, 2026: value text Medium/Semi-Bold Gray Text/Weak, Bold in Error / Disabled, as the field drop-down) | 277:4338 | 7 | State² + Required | Label, Placeholder, Error |
| Text Input - Label* | Right Icon (Nov 24, 2026: value text Medium/Semi-Bold Gray Text/Weak, Bold in Error / Disabled, as the field drop-down) | 303:4430 | 7 | State² + Required | Label, Placeholder, Error |
| Text Input - Label* | Right Double Icon (Nov 24, 2026: value text Medium/Semi-Bold Gray Text/Weak, Bold in Error / Disabled, as the field drop-down) | 2717:185 | 7 | State² + Required | Label, Placeholder, Error |
| Toggle | Label | 2282:1930 | 12 | Position × Size × State (On, Off, Disabled) | Label |
| Toggle | Large | 404:186 | 3 | State (On, Off, Disabled) | — |
| Toggle | Medium (was Small; Toggle `size="medium"`) | 2283:1939 | 3 | State (Off, On, Disabled) | — |
| Toggle | Toggle Button Medium (was Toggle Button; Toggle `size="medium" contained`: 44px) | 2634:295 | 1 | State × Size | — |
| Toggle | Toggle Button Small (Nov 23, 2026, was Toggle Button Tiny; Toggle `size="small" contained`: 32px, Tiny text) | 3584:1818 | 1 | State × Size | — |
| Scrollbar | Scrollbar | 431:266 | 1 | State | — |

## Components › Forms

| Page | Component | ID | Variants | Axes | Props |
|---|---|---|---|---|---|
| Button Group* | Part - Vertical | 79:1642 | 6 | Position (Top, Bottom, Center) × State (Default, Hover) | — |
| Button Group* | Part - Horizontal | 28:751 | 27 | Size (Large 76px, Medium 44px, Small 32px; renamed Nov 24, 2026 from Default / Small / Tiny) × State (Left, Center, Right, + Hover and Selected of each); Medium and the Selected states added Nov 12, 2026; Small (8 / 12 padding, 8px corners, Tiny/Regular) Nov 24, 2026 | — |
| Button Group* | Button Group / Horizontal* | 523:795 | 12 | Size (Large, Medium, Small; renamed Nov 24, 2026 from Default / Small / Tiny) × Position × State | — |
| Button Group* | Button Group / Vertical* | 523:821 | 4 | Position × State | — |
| Drop Down Button + Label (was Drop Down Label) | Default ("Open (example)" frame 3459:486 on the Drop Down Menu page, Nov 10–11, 2026; Nov 24, 2026: the box is a Drop Down Button Medium, Medium/Semi-Bold Gray Text/Weak, and Default - No Label was removed; Dec 30, 2026: State=Open added, the 4px Focus outline with the chevron up) | 481:856 | 9 | State (Default, Default - Light, Hover, Press, Focus, Error, Disabled, Required, Open) | Label, Select |
| Drop Down Label | chips | 2676:6014 | 1 | State | — |
| Drop Down Label | Drop Down Menu (component, added Nov 2, 2026; 16px inset and 8px between rows like Context Menu since Nov 6) | 3078:320 | 1 | — | — |
| Drop Down Button* | Large (was "Default"; "Open (example)" frame 3459:614 on the page, Nov 10–11, 2026: every Drop Down Button opens Menu Options) | 56:936 | 7 | State³ + Required (Nov 24, 2026: 2px Brand Teal Stroke/Weak; Dropdown `required`) | Select |
| Drop Down Button* | Medium (was "Small"; Nov 23, 2026: 12px all round, 8px before the chevron) | 478:1190 | 7 | State³ + Required (Nov 24, 2026: 2px Brand Teal Stroke/Weak; Dropdown `required`) | Select |
| Drop Down Button* | Small (was "Tiny"; Nov 23, 2026: 8px all round, 4px gaps, 8px corners, 16px chevron) | 3584:1718 | 7 | State³ + Required (Nov 24, 2026: 2px Brand Teal Stroke/Weak; Dropdown `required`) | Select |
| Drop Down Icon Button | Large (was Drop Down Button › Icon*; Nov 23, 2026: 28px icon) | 56:1083 | 6 | State³ | — |
| Drop Down Icon Button | Medium (Nov 23, 2026) | 3595:3716 | 6 | State³ | — |
| Drop Down Icon Button | Small (Nov 23, 2026) | 3595:3747 | 6 | State³ | — |
| Drop Down Icon + Label Button | Large (was Drop Down Button › Icon and Label) | 56:1075 | 6 | State³ | Select |
| Drop Down Icon + Label Button | Medium (Nov 23, 2026) | 3595:4477 | 6 | State³ | Select |
| Drop Down Icon + Label Button | Small (Nov 23, 2026) | 3595:4555 | 6 | State³ | Select |
| Editable Cell | Editable Cell ("Open (example)" frame 3459:176 on the page, Nov 10–11, 2026: the select with Menu Options under it) | 2903:32 | 7 | Type (Input, Select, Read Only) × State (Default, Error, Hover) | Value |
| ListBox* | List Item / Icon | 432:998 | 6 | State² | Label |
| ListBox* | List Item / Avatar | 432:1109 | 6 | State² | Label |
| ListBox* | List Item / Tree | 500:2049 | 6 | State² | Label |
| ListBox* | List Item / Checkbox | 432:1053 | 6 | State² | — |
| ListBox* | List Item / Category | 433:1484 | 1 | State | — |
| ListBox* | List Item / Default | 433:1149 | 6 | State² | Label |
| ListBox* | ListViews* (Appearance added Nov 10–11, 2026: List = the existing five; Menu = the Menu Options look, 3457:809, 3457:828, 3457:847, 3457:890, 3457:939) | 433:1231 | 10 | Type (Default, Avatar, Category, Checkbox, Chevron) × Appearance (List, Menu) | — |
| ListBox* | Tree List* | 501:2238 | 1 | State | — |
| OTP Input* | OTP Input* | 414:1616 | 6 | State² | Label |
| Text Input - Autocomplete* | Text Input - Autocomplete* | 449:2189 | 4 | State (Default, Activated Search, Active Input, Selected) | — |
| Text Input - Numeric* | Text Input - Numeric* (Nov 24, 2026: value text Medium/Semi-Bold Gray Text/Weak, Bold in Error / Disabled, as the field drop-down) | 397:691 | 6 | State² | Label, Placeholder, Error |
| Drop Down - Filter Chip | Default ("Open (example)" frame 3459:384 on the page, Nov 10–11, 2026) | 2678:7113 | 10 | State (…, Default - Light, Press - Alt, Press - No Panel, Required) | Label, Select |
| Drop Down - Selector | Autocomplete / Dropdown | 451:779 | 6 | State (Default, Hover, Active, Active Input, Selected, Disabled) | Label |
| Drop Down - Selector | Autocomplete / Dropdown / Chips | 2747:6026 | 6 | State (same) | Label |
| Drop Down - Selector | Autocomplete / Dropdown / Photo Library | 2781:1158 | 5 | State | Label |
| Drop Down - Selector | Dropdown Selector (Nov 10–11, 2026: restyled to the Menu Options rows: 8 × 12px, 8px corners, no divider stroke, hover Gray Fill/Hover; Medium/Regular kept for dense lists) | 455:455 | 4 | State (Default, Hover, Indent, Indent Hover) | Label, Show Icon |
| Drop Down - Selector | Dropdown Holder (Nov 10–11, 2026: the Menu Options panel: Surfaces/Overlay, 12px corners, Drop Shadow, 16px inset, 8px gaps, no Info Strong outline) | 455:472 | 3 | State (Scrollbar, Default, Gallery) | — |
| Drop Down - Selector | Chip | 455:696 | 1 | State | Label |
| Captcha | Captcha | 544:60 | 2 | State (Unchecked, Checked) | — |
| Dropdown Tree* | Dropdown Tree* | 462:1445 | 5 | State (Default, Active, Active Hover, Active Open, Selected) | — |
| Multiselect Dropdown* | Multiselect Dropdown* | 455:647 | 5 | State (Default, Active, Active Hover, Active Selected, Selected) | Select |
| Rating* | Rating* | 408:370 | 1 | State | Label |
| Search Bar | Search Input | 605:10332 | 5 | State (Default, Active, Disabled, Focus, Hover) | Label |
| Search Bar | Searched List Type | 2539:4739 | 4 | Type × State | Name, Nickname |
| Signature* | Signature Pad* | 399:486 | 2 | State (Default, Active) | Label |
| Slider* | Range Slider* | 398:1585 | 2 | State (Default, Active) | — |
| Upload Document | Upload File | 2334:4353 | 2 | State (Default, Hover) | — |

## Components › Feedback

| Page | Component | ID | Variants | Axes | Props |
|---|---|---|---|---|---|
| Skeleton* | Skeleton* | 521:345 | 4 | Shape (Circle, Bar, Block, Square) | — |
| Message | Message | 503:3072 | 2 | State (Default, Hover) | Title, Body |
| Message | Message | 503:3176 | 8 | Type (Info, Caution, Error, Success) × State | — |
| Toast | Toast (added Nov 2, 2026; coded as src/components/Toast) | 3079:263 | 4 | Type (Info, Success, Caution, Error) | — |
| Action Banner | Action Banner (standalone; added Nov 12, 2026 from the Inventory printer › Print Jobs frame; coded as src/components/ActionBanner) | 3506:3 | 1 | — | Title, Body |
| Notification Box* | Notification Box* | 744:4494 | 4 | Type (Alert, Chat, Email, Read) | — |
| Progress Bar* | Progress Bar* | 520:583 | 2 | Style (Default, With Percentage) | — |
| Progress Bar* | Progress Circle | 520:588 | 2 | Style | — |

## Components › Overlays

| Page | Component | ID | Variants | Axes | Props |
|---|---|---|---|---|---|
| Overlay | Overlay | 717:18047 | — | standalone | — |
| Tooltip* | Large* | 435:368 | 4 | Position (Top, Bottom, Left, Right) | Label |
| Tooltip* | Small* | 497:785 | 4 | Position | Label |
| Context Menu* | Menu Item | 485:1008 | 6 | State (…, Selected added Nov 2, 2026) | Show Icon, Show Submenu, Label |
| Context Menu* | Context Menu* | 486:92 | 1 | State | — |
| Menu Options | Menu Options / Default (the drop-down menu panel: 16px inset, 12px corners, Menu Item rows; Nov 24, 2026: gap 0 with a Menu Options / Divider between rows, so they still sit 8px apart; Volt: ListBox `menu`) | 3352:6146 | 1 | Property 1 (Default) | — |
| Menu Options | Menu Options / Divider (standalone component, Nov 24, 2026: 8px tall, a 1px Gray Stroke/Weakest (5%) line centered; between drop-down options, none under the last) | 3668:1702 | — | — | — |
| Modal* | Dialog / Modal | 429:687 | 2 | Style (Default, Scrollbar) | Title, Body |
| Modal* | Modal - Dynamic (Nov 10, 2026: the header is a column: "Title Row" 3438:235 holds the title and the controls, the Description 2684:8298 is its own full-width row below) | 2684:8355 | 1 | State | — |
| Modal Screen | Modal Screen* | 805:922 | — | standalone | — |

## Components › Data display

| Page | Component | ID | Variants | Axes | Props |
|---|---|---|---|---|---|
| Drop Down - Accordion* | Categories | 476:5 | 4 | Type (Item, Category) × State | Show Icon |
| Drop Down - Accordion* | Drop Down - Accordion* | 477:64 | 2 | State (Default, Open) | — |
| Card* | Card* | 2220:3790 | 4 | Mode (Edit, Save, Active, Title) | Label |
| Timeline | TimeLine | 440:1994 | 1 | State | — |
| Timeline | Status Step | 2899:7484 | 9 | State (Done, Current, Upcoming) × Property (Start, Middle, End) | Label |
| Timeline | Status Connector | 2900:5 | 2 | State (Done, Upcoming) | — |
| Data Headers* | User Headers | 707:5584 | 7 | Screen (Users, Departments, Locations, Roles, Supervisors, Tags, Notes) | — |
| Data Headers* | Header Item | 754:2169 | 9 | State (Default, Default - 2 Icons, Stretched, Stretched 2 icons, Stretched - Hover, Stretched - Ascending, Stretched - Descending, Stretched - Filter Active, Stretched - No Filter). The Data Table Header uses the Stretched states, coded as DataHeader `stretched`: label + 16px sort chevron 4px after it, the Preferences filter (16px on a 20px tile at 5% gray, icon Foundation/Transparent/200) at the far edge, hidden until the item is hovered (Hover); Ascending / Descending put the chevron on the 5% tile with Icon=Sort Ascending / Descending; Filter Active is Brand Teal Fill/Weak with a white icon; No Filter for a column without one (a list of 10 rows or fewer, or values that don't repeat). Stretched 2 icons isn't coded | Label |
| Data Headers* | Tenant Headers* | 1098:813 | 1 | State | — |
| Data Rows* | Data Rows | 707:5559 | 7 | Screen | Show Shade |
| Data Rows* | Row Item | 759:2011 | 1 | State | Value, Show Slot, Show Value |
| Data Rows* | Slot* | 765:10067 | 1 | State | — |
| Data Rows* | Tenant Rows* | 1098:940 | 1 | State | — |
| Data Table | Data Table | 3131:272 | 1 | — | Header and Row 1–5 exposed |
| Data Table | Data Table Header | 3131:247 | 1 | — | Checkbox, Actions; Column 1–5 exposed |
| Data Table | Data Table Row | 3131:246 | 4 | State (Default, Striped, Hover, Selected) | Checkbox, Actions; Cell 1–5 exposed |
| Data Table | Status (added Nov 2026; `<Status active>`) | 3412:428 | 2 | State (Active, Inactive) | — |
| Data Table | Row Status (dot status + •••; uses Status since Nov 2026) | 3321:239 | 2 | Status (Active, Inactive) | Actions |
| Data Table | Two Line Cell (added Nov 12, 2026; `<TwoLineCell>`) | 3520:431 | 2 | Type (Text, Link) | Title, Description, Show Description; Link exposes its Hyperlink Small |
| Page Tracker | Tracker | 708:1452 | 1 | State | — |
| Cards | Card / Large | 3085:7392 | 1 | Property 1 (Default) | — (content is a slot) |
| Cards | Card / Row / Small | 3085:7384 | 2 | Property 1 (Default, Variant2 = teal) | — |
| Cards | Card / Tabs (added Nov 4, 2026; coded in the app's All tabs overview, src/app/shell/AllTabsModal; states pushed from code Nov 4) | 3264:5922 | 4 | State (Default, Hover, Focus, Current) | — (preview, Title, Description, close button) |
| Tiles | Tile / KPI | 3168:3913 | 4 | Property 1 (Default, Hover, Focus, Disabled) | Label, Value, Note; Icon (instance swap) |

## Components › Navigation

| Page | Component | ID | Variants | Axes | Props |
|---|---|---|---|---|---|
| AppBar* | AppBar* | 477:906 | 1 | State | — |
| Breadcrumb | Parts | 1537:1525 | 2 | Position (Start, Next) | Label |
| Breadcrumb | Default | 1537:1545 | 4 | Levels (1–4) | — |
| Button Side Menu | Side Menu / Tier 1 / Default | 683:2282 | 6 | State¹ | Label |
| Button Side Menu | Side Menu / Tier 1 /Compact | 2171:2645 | 6 | State¹ | Label |
| Button Side Menu | Side Menu / Tier 2 / Default | 685:196 | 6 | State¹ | Label |
| Button Side Menu | Side Menu / Tier 2 / Label | 2190:5985 | 6 | State¹ | Label |
| Button Side Menu | Side Menu / Tier 2 / Compact | 2171:2677 | 6 | State¹ | Label |
| Menu Sidebar* | Menu Sidebar Item | 490:750 | 5 | State | Label |
| Menu Sidebar* | Menu Sidebar* | 490:809 | 1 | State | — |
| Tab Bar* | Tab / Small | 494:266 | 5 | State (Default, Current Tab, Disabled, Focus, Hover) | — |
| Tab Bar* | Tab / Tiny* | 742:4310 | 5 | State | — |
| Tab Bar* | Tab Content | 494:454 | 1 | State | — |
| Tab Bar* | Tab Bar* | 494:338 | 1 | State | — |
| Main Drop Down* | Main Drop Down* | 711:13334 | 5 | State | Label |
| Main Nav › Tab Bar | Tab Bar (All tabs button and Crowded added Nov 4) | 2133:4457 | 5 | Active Tab (First–Fourth, Crowded) | — |
| Main Nav › Tab Bar | Tab Button | 1994:336 | 5 | State (First / Last, Active, Inactive, Compact Active, Compact Inactive) | — |
| Main Nav › Tab Bar | Tab Label | 1994:326 | 4 | State (Default, Hover, Compact, Compact Hover) | Label |
| Main Nav › Tab Bar | Tab Small | 2049:540 | 2 | State | — |
| Main Nav › Header | Header | 708:1883 | 2 | State (Default, Notifications) | — |
| Main Nav › Tier 1 | Tier 1 | 708:1635 | 2 | State (Default, Compact) | — |
| Main Nav › Tier 1 | Side Sub Menu | 2131:4190 | 1 | State | Title |
| Main Nav › Tier 1 | Top Navigation | 2172:4052 | 3 | Size (Large, Medium, Small) | — |
| Main Nav › Tier 2 | Tier 2 | 708:1647 | 3 | State (Default, Collapsed, Label) | — |
| Main Nav › Tier 3 | Tier 3 Labels | 2642:3610 | 4 | Labels (1–4) | — |
| Main Nav › Tier 3 | Tier 3 Label | 2642:3631 | 1 | State | Label, Value |
| Main Nav › Tier 3 | Tier 3 (Nov 23, 2026: Sticky added and Collapsed regrouped into one row; Jump Links built in, off by default; Nov 24, 2026: Expanded Back button is Button Icon Small, 32px) | 2644:3738 | 3 | State (Expanded, Collapsed, Sticky) | Jump Links |
| Main Nav › Tier 3 | Tier 3 Icon | 2648:4086 | 4 | Size × State | — |
| Interior Nav › Sub Menu | Sub Menu | 708:1502 | 3 | State (Default, Tiny, Text) | — |
| Interior Nav › Tier 4 | Tier 4 | 3091:12939 | 3 | Property 1 (Warehouse) × Property 2 (Overview, Table View, Table View - 2) | — |
| Interior Nav › Jump Links | Jump Link (Nov 23, 2026) | 3582:11 | 4 | State (Default, Hover, Focus, Current) | Label |
| Interior Nav › Jump Links | Jump Links (seven exposed Jump Link instances; 16 above, 24 at the sides, 0 below; 12px gap, wraps, Surfaces/Overlay, bottom corners 12; used inside Tier 3) | 3584:2032 | 1 | Property 1 (Default) | Show Link 1–7 |
| Interior Nav › Footer | Footer (Nov 10, 2026: the copyright text hugs, the version text fills the space between it and the links with its text centered, 24px gap) | 1544:2832 | 1 | State | — |

## Templates

| Page | Component | ID | Variants | Axes | Props |
|---|---|---|---|---|---|
| Help Center | Help Article Row | 2903:53 | 4 | Type (Compact, Result) × State | Title, Meta, Path, Snippet |
| Help Center | Help Category Card | 2921:7899 | 2 | State | Title, Description, Count |

## Scaffolding, testing and unused

| Page | Component | ID | Notes |
|---|---|---|---|
| Holder | Holder / Header / Footer | 79:1514, 28:650, 28:651 | Page-frame scaffolding; 31 hardcoded fills |
| Cover | Cover | 574:1238 | File cover |
| ***Testing*** | Box* | 707:5534 | No description |
| MultiColumn ComboBox -- not used* | Items*, Column*, Table* | 464:1967, 464:1983, 464:2032 | |
| Date Input -- not used* | Date Input* | 2903:18 | Proposal |
| Status Pill -- not used | Status Pill | 2895:7444 | Proposal: Gray/Teal Pill colors |
| Menu Bar -- not used* | Menu Bar*, box* | 490:646, 605:10806 | |
| Toolbars -- not used | Toolbar | 707:5627 | 7 screen variants |
| Modal Dialog - not used | Modal - Dialog* | 2831:8727 | Moved off the Modal page Nov 6, 2026: no instances in Base, Shell or Inventory. Coded as `Modal variant="confirm"` (Storybook only; `AppModal` never uses it). 1 variant (State); props Title, Description |
