# Ecommerce POS: Tailwind → React migration

Source of truth: `../tailwind` (89 pages). Reference architecture: `dreams-erp/release v1.0.4/react`. PrimeReact is the only UI plugin.

## Progress
```
MIGRATION PROGRESS   [##########----------]  ~50%
Phase 1  Tailwind → React
  ✅ S1  Audit (below)
  ✅ S2  React foundation
  ✅ S3  PrimeReact wrappers + skins
  ✅ S4  Authentication (7 pages + terms/privacy)
  ⬜ S5  Modules 15/15 (all done)
  ✅ S6  React validation
Phase 2  React → Next.js   done (S7–S10), see ../nextjs/MIGRATION_PROGRESS.md
Next step: S7, Next.js foundation (React phase complete). Before starting, decide with the user whether to proceed to Next.js now.
```

## S2/S3 foundation: what exists
- Vite 8 + React 19 + TS, Tailwind v4 (CSS-first, `src/style/style.css` copied unchanged from the source), `@tabler/icons-webfont`, react-router 7, redux-toolkit (`layout`, `auth` slices), react-query, axios client + `createCrudService` (mock/localStorage or real API through `VITE_USE_MOCK`).
- Base path: `/` in dev, `/ecommerce-pos/react/` for `vite build`. Router basename follows `BASE_URL`. Images live in `public/assets/img`.
- All 89 source pages have a route in `src/routes/all_routes.ts`. Un-migrated pages render `PagePlaceholder`. Sidebar data was generated from `partials/sidebar.html` into `src/utils/sidebarMenu.ts`.
- Shell: `layout/AppLayout` with `CommonSidebar` (rail + flyouts + outlet switcher), `CommonHeader` (search + Ctrl K, create menu, theme, notifications, profile), `CommonFooter`.
- PrimeReact wrappers in `src/components/prime/`: `DataTable` (sort, search, paginate, select), `Select`/`TagSelect`, `DatePicker`/`DateRangePicker`, `Dialog` (modal + drawer), `confirm` + `ConfirmHost`, `ToastHost` + `notify`, `Tooltip`. Skins: `src/style/primereact.css`.
- `views/dashboard/Dashboard.tsx` is a foundation page that exercises each wrapper; the real dashboard is a module task.
- Checks: `typecheck`, `lint`, `build` pass. Browser-checked on desktop and a 390px viewport: shell, flyout, select, date picker, dialog, confirm, toast, dark theme. Not yet checked: date range, tag select, drawer, tooltip, table sort/paginate/select, notifications and profile menus.

## Script → React mapping
| Source | React |
|---|---|
| Choices.js | `Select` / `TagSelect` (PrimeReact Dropdown/MultiSelect) |
| flatpickr | `DatePicker` / `DateRangePicker` (PrimeReact Calendar) |
| `<dialog>`, drawers, confirm | `Dialog`, `confirm` |
| toast stack | `ToastHost`, `notify` |
| JS-rendered lists + `#pager` | `DataTable` |
| Chart.js | `chart.js` wrapper component (module phase) |
| d3-geo world map | React component (dashboard module) |
| `pos-scene.js` canvas | `useEffect` component (pos module) |
| `assistant.js` AI bot | React component over the service layer (shell follow-up) |
| localStorage mock db in `script.js` | `core/api` services + `core/data` mock |

## Audit findings to act on later
- `script.js` is an 11.8k-line flattened bundle; each page's logic is ported per module, not wholesale.
- Dead tooling in the source: `scripts/make-pages.mjs`, `tools/gen-pages.mjs`, unused `autoprefixer`, lockfile ignored in `.gitignore`, `dist` not ignored. Listed for approval at S11; nothing deleted.
- CSS issues carried over unchanged: 312 hex + 198 rgba hard-coded colors, 21 `!important`, duplicate `live-ping` keyframes, stale `.nav-link/.nav-group-btn/.nav-panel` rules, three card and three button patterns.
- Not yet built: module pill nav (`.cnav`, from `tools/navs.mjs`), AI assistant, page loader.
- (Resolved in S6) vendor chunks split.

## Proposed UI/content changes (need approval; none applied)
000. Notifications page: preference toggles save in React (dead in the original). APPROVED 2026-11-26: keep working toggles.
00. Store pages: (a) drag-to-reorder on Homepage Sections / Navigation Menus was added (original has Up/Down only); (b) settings pages confirm before in-app navigation with unsaved changes (original only had the browser prompt); (c) Website Banners shows its own hero (original shows the Tax Settings hero by mistake). APPROVED 2026-11-26: keep (a), (b) and (c).
0. Inventory Reports: the original page shows the Integrations hero by mistake; the React port shows the Inventory Reports hero. Keep (recommended) or copy the bug?
1. Fonts: replace the blocking Google Fonts `@import` with a self-hosted font. Visual output stays the same.
2. Remove the duplicate `live-ping` keyframes (the later one already wins, so no visible effect).
3. The index page loader runs 5 s on every load; consider shortening.
4. Source pages mix light and dark defaults (`index.html` light, `blank.html` dark); the React app uses one saved theme.
5. Replace hard-coded colors with tokens where values match.

## S4 Authentication (done)
- Pages: login, register, forgot-password, reset-password, email-verification, two-step-verification, lock-screen, plus terms and privacy-policy. Layout in `components/auth/AuthFrame` (art panel + card); views in `views/auth`, `views/legal`.
- Session: `core/auth/authStorage` (localStorage when "keep me signed in", else sessionStorage), `authSlice` restores it, `RequireAuth` redirects to `/login` and Login returns to the page asked for. Sign out clears it.
- API: `core/api/services/authService` runs against the demo account in mock mode (admin@dreamspos.com / Admin@123, code 123456) and calls `/auth/*` otherwise. The axios client sends the Bearer token and clears the session on 401.
- Differences from the source (behavior only, look unchanged): verification email now travels in router state instead of sessionStorage; forms use React state instead of DOM scripts.
- Browser-verified: unauth redirect, empty-form errors, demo sign-in + redirect + toast, all 7 auth pages and terms render, wrong then correct OTP (email verification). Not exercised: register submit, forgot/reset flow, two-step submit, lock-screen unlock, sign out, mobile layout.

## S5 Dashboards module (React done, browser-checked lightly)
- Pages: Overview (`/`), Classic (`/dashboard-classic`), Sales, Analytics, Live Activity. Sales/Analytics/Live use the shared deterministic model in `views/dashboard/shared/` and `DashPage` + `DashBlock`; Overview and Classic have their own markup under `views/dashboard/overview/` and `classic/`.
- Shared pieces added: `core/data/catalog.ts` and `mstore.ts` (typed ports of the catalog and module stores), `KpiCards`, `SvgCharts` (line/bar/donut/hbars/funnel), `ModuleHero` + `utils/moduleNav.ts` (pills for every module), `SimpleTable`, `Pill`, `Person`, `ExportButton`, `utils/format.ts`, `utils/csv.ts`. New deps: d3-geo, topojson-client, world-atlas.
- Deviations: Overview and Classic POS canvases use small local fixtures instead of the catalog/shop stores; Classic scopes its CSS through `data-skin`/`data-page` attributes set while mounted; Overview's loader only plays when the page is opened fresh; toasts use PrimeReact. Charts on Overview/Classic use Chart.js or SVG as in the source.
- Verified: typecheck, lint (0 errors), build; Sales, Analytics, Live (ticks every 3 s), Classic hero and Overview load without console errors. Not verified: tablet widths, dark mode on Overview, reduced motion, Classic refresh/skeleton, side-by-side pixel comparison of every section.
- (Resolved in S6) bundle split; no chunk over 500 kB.

## S5 Catalog module (React done)
- Pages: products, product-details, add-product, categories, sub-categories, product-attributes, product-variants, brands, product-reviews, inventory (`src/views/catalog/`). Shared pieces added: Chip, Thumb, Stars, StockBar, Empty, Switch, Pager, BulkBar, FormField, `useSelection`, promise `confirmBox`, `flash`, csv/html/image utils.
- React Compiler gotcha: it caches reads of the mutable in-place `db`, so stale UI followed saves. Pages either carry `"use no memo"` (16 files) or pass a revision number into data reads. Keep doing this for any page reading `db`/mutable stores, or move stores to a subscribe-based hook.
- Follow-ups: (1) `moduleNav.ts` has no catalog group, so four page folders each have a local `CatalogHero` copy; add the group and replace them with `ModuleHero`. (2) Product Details reads the shop store through `productDetails/shop.ts` (key `dreams-pos:shop:v1`); sales/buyers/wishlist tabs stay empty until the shop store is ported (orders module). (3) The original footer "Reset demo data" button is not built. (4) Dialog headers in catalog pages use `.dlg-panel` markup on PrimeReact Dialog, not the shared Dialog wrapper.
- Verified: typecheck, lint (0 errors, 12 warnings), build; every page loads with no console errors; each agent exercised its own pages' main flows in the browser (search, filter, sort, paging, selection and bulk bars, add/edit/delete with confirms, dialogs and drawers, validation, CSV). Not verified: side-by-side pixel comparison of most pages, mobile and dark mode, drag-drop (variants/attributes reorder, image upload), CSV file upload.

## S5 Orders module (React done)
- Foundation for Orders/Customers/Payments/Shipping/Marketing: `core/data/shop.ts` + `shopSeeds/*` (typed ports, key `dreams-pos:shop:v1`, `subscribe`/`getRevision`, `useShop()`), `components/shop/*` (chips, cells, Timeline, Metric...), `ListPage` (config-driven list page, API documented at the top of `components/shop/ListPage.tsx`), `FormDialog`/`useFormDialog`.
- Orders: 8 list pages share `views/orders/shared/listConfig.tsx`; workflow (accept, pack, ship with courier, deliver, cancel, return, refund, restock, mark paid...) in `shared/workflow.ts`; Order Details in `OrderDetails.tsx`. Product Details now reads the live shop store, so its sales/buyers/wishlist tabs fill in.
- Verified: typecheck, lint (0 errors), build; list-page tabs/counts/filters match the original; workflow, bulk actions, create order, CSV, notes exercised in the browser. Not verified: saving an order edit, print, clipboard, `?customer=` filter, delayed-shipment banner, mobile, dark mode, pixel comparison.
- Deviation: "Create order" only on All Orders and New, hidden elsewhere via a wrapper class.
- Parity audit 2026-11-30 (orders + customers, headless Chrome text diff against the original): page text, tab panels, row actions, all drawers, workflow dialogs/confirms, validation, toasts and end states match. Fixed: orders crumb "Orders" + pill icons (moduleNav), module crumb links (groupTo) on all 14 pages, group description limit 140, Order Details KPI rise animation.

## S5 Customers module (React done)
- Pages: customers, customer-groups, customer-details (8 tabs + dialogs), customer-reviews, customer-wishlist (`src/views/customers/`). Four are `ListPage` configs; details is custom.
- Verified in the browser by the agent: numbers match the original for KPIs/tabs/profile; CRUD, bulk actions, group rules, moderation, offers, details tabs and dialogs. Not verified: mobile, dark mode, clipboard copy, `?customer=` filter on Orders.
- Known: ListPage filter changes made in one tick can override each other (router setSearchParams race); only seen when scripted.
- Login page now opens prefilled with the demo email and password.

## S5 Payments module (React done)
- Pages: transactions, payment-methods, refund-management, invoices, tax-management, payouts (`src/views/payments/`), all `ListPage` configs. Invoice print opens a new window with `document.write` + `print()` like the original.
- Verified by the agent in the browser: Transactions KPIs/tabs match the original; refund approve/process/reject/create, method toggle and edit, invoice remind/void/mark paid, tax rate CRUD with default guards, payout retry/mark paid/statement. Not verified: numbers on the other five pages vs the original, search/sort/paging on each page, CSV on most pages, real print window, mobile, dark mode.
- (Fixed in parity audit D) refund order select shows "Choose a paid order…" (FormDialog `emptyOption`).

## S5 Shipping module (React done)
- Pages: shipping-methods, shipping-zones, delivery-partners, shipment-tracking (AWB/order lookup, scans, delay, deliver), delivery-charges (custom rate card + calculator) in `src/views/shipping/`.
- Verified by the agent: KPIs, tab counts and first rows match the original on all five pages; search/sort/filters/paging match on four; CRUD, toggles, blocked deletes, tracking flows, charges save/discard and calculator exercised. Not verified: mobile, dark mode, pixel diff, scan "Delivered" option.
- Parity audit D: tracker box and Email Marketing audience/templates render in the new ListPage `top` slot (hero → block → KPIs, as the original DOM); breadcrumbs match the original (`crumb`/`groupTo` on ListPage, moduleNav labels Payments/Shipping/Marketing). Two pill icons may still differ.

## S6 React phase validation (done, 2026-11-26)
- Shell items finished: Dreams AI assistant (`components/ai-assistant/`, lazy logic chunk, admin shell only, hidden on POS as in the original); footer "Reset demo data" on the 76 pages where the original shows it; catalog group added to moduleNav and the four local CatalogHero copies replaced by ModuleHero (optional `crumb`/`groupTo`/`actionsClass`); shared FormDialog gained the date-time picker (`DateTimePicker`), marketing's MktFormDialog removed.
- Bundle: vendor chunks (react, charts, map) split in vite.config.ts; main entry ~189 kB, no chunk over 500 kB.
- Checks: typecheck clean; lint 0 errors / 22 warnings (React Compiler advisories + fast-refresh); production build passes.
- App-wide smoke test (scripted, every one of the 89 routes): desktop 1280 px light and 375 px dark: no console errors, no empty or placeholder pages, no horizontal overflow, dark theme applied everywhere.
- Inventory: all 89 source pages have a React route with a real page; no placeholders remain.
- Still not covered by tests: pixel-level comparison per page, real print dialogs, clipboard, drag with a real mouse.
- Module reports: see each "S5 ... module" section above (what was ported, verified, not verified, deviations).

## S5 POS terminal (React done)
- `/pos` uses `PosLayout` (rail + topbar, no footer, as pos.html). Page in `src/views/pos/` (model.ts from M_pos, variant + receipt dialogs).
- Verified by the agent: grid, category counts, stats, demo cart and totals match; discount %/₹, cash change/short, card; receipts POS-#### match; stock decrement + inventory movements; outlet switch; shortcuts (/ and F9); 375 px layout. Not verified: real print dialog, "Stock changed" checkout path, mobile "View sale" scroll behaviour, dark mode.

## S5 Settings module (React done)
- Pages: general, payment, shipping, tax, email (test email), seo (live previews), integrations (16 seeded, connect/configure/disconnect), system (cache, backup, reset demo data) in `src/views/settings/`. `shared/SettingsForm.tsx` is a local settings form variant with previews/hero actions/extra cards on top of the engine pieces.
- Verified by the agent: all field labels, defaults, options, hints and validation messages match the original on every page; payments/email/seo/system/integrations flows exercised; reset demo data restores 66 orders / 30 products and keeps the login. Not verified: general/shipping/tax save flows, mobile, dark mode, pixel diff.

## S5 Access module (React done)
- Pages: admin-users, roles, permissions (custom role × module matrix with save bar), activity-logs, audit-logs (`src/views/access/`, demo data in `shared/data.ts`). Demo roles are NOT wired into the real route guard.
- Verified by the agent: headings, tabs/counts, filters/sorts, first rows, pager match the original on all five; audit/activity/admin filters+sorts+CSV match; invite/edit/suspend/remove with last-Owner guards, role CRUD, permission matrix save/discard exercised. Not verified: KPI numbers beyond Admin Users, Roles CSV, mobile, dark mode, pixel diff.
- Parity note: Permissions only uses the browser leave prompt (as the original); the in-app unsaved-changes confirm was approved for settings pages only.

## S5 Support module (React done)
- Pages: support-tickets, live-chat (custom: thread, simulated replies, mobile list/thread views), contact-messages, faqs, notifications (`src/views/support/`). Engine: `EngineListPage` gained optional `after` (sections after the list card).
- Verified by the agent: headings, KPIs, tab counts, first rows, pager match the original on all five; ticket/message/FAQ/notification flows and live chat exercised. Not verified: dark mode, pixel diff, all sorts, CSV on Contact Messages and FAQs.
- Fixed in KpiCards: values rounding to zero printed "-0".
- Note: notification preference toggles do nothing in the original (handler never attached); the port saves them with the original's toast. Listed under Proposed changes.

## S5 Store/CMS module (React done)
- Engine foundation for Store/Support/Access/Settings: `src/components/engine/` (EngineListPage, SettingsPage, CustomPage, EngineShell, field renderer + formLogic, helpers). API in each file's doc comment. `prime/DatePicker.tsx` gained an `invalid` prop.
- Pages: store-profile, store-settings, website-banners, homepage-sections, navigation-menus, cms-pages, blog-management (`src/views/store/`).
- Verified by the agent: headings, KPIs, tab counts, first rows, pager match the original on all 7; blog filters/paging/search match; CRUD, validation, bulk, CSV, settings save/discard/validation exercised. Not verified: mobile, dark mode, pixel diff, real-mouse drag, banners colour preview.
- Added beyond the original (need approval, see Proposed changes): drag-to-reorder on Homepage Sections and Navigation Menus; in-app "unsaved changes" confirm on settings pages. Banners shows its proper hero (original shell has the Tax Settings hero by mistake).

## S5 Reports module (React done)
- Pages: sales-reports, revenue-reports, product-performance, customer-analytics, inventory-reports, conversion-analytics (`src/views/reports/`, models in `shared/model.ts` on top of the dashboard model). `SimpleTable` gained optional `foot`/`empty`; `DashPage` gained optional `gridId` ("blocks" gives the original `#blocks` align-start; now passed on the three dashboard pages too).
- Verified by the agent: every page × every range matches the original on KPI text, block text, chart labels, table rows and CSV content; sorts and filters too. Not verified: mobile, dark mode, real print dialog.
- Deviation: the original inventory-reports.html has the wrong hero (Settings › Integrations); React shows the proper "Inventory Reports" hero. (Listed under proposed UI/content changes.)

## S5 Marketing module (React done)
- Pages: coupons, discounts, flash-sales (live countdowns), campaigns, gift-cards, affiliate-marketing, email-marketing (`src/views/marketing/`).
- Verified by the agent: KPIs, tab counts, first rows, sorts, a filter and search match the original on all seven pages; CRUD with validation, toggles, bulk actions, drawers, countdowns, gift card reveal/top-up, affiliate payouts, email send/schedule exercised. Not verified: CSV beyond Coupons, mobile, dark mode, pixel diff, real clipboard.
- Done (cleanup): the shared FormDialog renders `datetime-local` with `DateTimePicker` (components/prime/DatePicker.tsx + datetime.css) and has an opt-in select `emptyOption`; Flash Sales and Email Marketing use ListPage `form` again (Add button, built-in Edit); `MktFormDialog` removed.

## Cleanup (2026-11-26)
- Catalog follow-ups (1) and (3) done: `moduleNav.ts` has a `catalog` group; all catalog heroes (incl. Add Product) use `ModuleHero` (new optional props `crumb`, `groupTo`, `actionsClass`); the four local `CatalogHero` copies are deleted. CommonFooter shows "Reset demo data" (confirmBox + `resetDemo`) on every app page except index, dashboard-classic, blank, auth, legal, POS, matching where the original boot() runs.

## UI parity fixes (shared layer, 2026-11-26)
- Toast: PrimeReact Toast now renders the template's `.toast` card (round toned icon + one line, no close button), via `components/prime/ToastContent.tsx`; `core/ui/feedback.ts` became `feedback.tsx`.
- Dropdowns: the template turns every `select.fld` into a Choices.js dropdown. New `components/prime/FldSelect.tsx` is a drop-in for `<select className="fld">` (same value/onChange/<option> API) on PrimeReact Dropdown; all 29 native `select.fld` in the ported pages now use it. `.sel-*` skin rewritten to mirror `.choices.fx` (chevron, radius, panel shadow, option sizes, "Search…" box after 8 options, `fld-sm` size). Selects in the pager and bulk bar stay native, as in the original. Rule for new pages: use FldSelect, never a bare `select.fld`.
- Date picker: restyled to flatpickr's default theme (the template uses it unmodified): plain field without icon, no button bar, "dd M yy" format by default.
- Shared `components/prime/Dialog.tsx` now renders the template's `.dlg` / `.dlg-panel` markup (head with optional icon + subtitle, body, foot); the unused PrimeReact ConfirmDialog host and `prime/confirm.ts` were removed (pages use `confirmBox`).

## Approved UI changes
- 2026-11-30: Login page opens prefilled with the demo credentials (requested by the user).
- 2026-11-26: Notifications page preference toggles save (they were dead in the original).
- 2026-11-26: store pages: drag-to-reorder on Homepage Sections and Navigation Menus; in-app unsaved-changes confirm on settings pages; Website Banners shows its own hero.

## Log
- 2026-11-25: audit; React base built and verified.
- 2026-11-25: S4 auth + legal pages built; typecheck, lint, build pass.
- 2026-11-25: dashboards module ported (5 pages); shared catalog/mstore data and report components added.
- 2026-11-25: catalog module ported (10 pages) by five parallel agents; combined build checked.
- 2026-11-26: shop foundation and orders module (9 pages) ported.
- 2026-11-26: customers module ported (5 pages); login prefilled with demo credentials.
- 2026-11-26: payments module ported (6 pages).
- 2026-11-26: shipping module ported (5 pages).
- 2026-11-26: UI parity fixes for toast, dropdowns, date picker and dialog wrapper.
- 2026-11-26: marketing module ported (7 pages).
- 2026-11-26: reports module ported (6 pages); dashboards use the #blocks grid alignment.
- 2026-11-26: module engine and store/CMS module (7 pages) ported.
- 2026-11-26: support module ported (5 pages); KPI "-0" fix.
- 2026-11-26: access module ported (5 pages).
- 2026-11-26: settings module ported (8 pages).
- 2026-11-26: POS terminal ported; all 15 modules done in React (S5 complete).
- 2026-11-26: S6 done: shell items, bundle split, full-route smoke test (desktop light + mobile dark).

## Parity audit D: Payments, Shipping, Marketing (2026-11-30)
- Scripted side-by-side diff (main text per tab, card/table view, empty search state, add form + empty submit, every row action's dialog/drawer/confirm/toast, bulk bar actions, CSV and statement downloads, invoice print HTML) on all 18 pages; tracking lookup/not-found and delivery-charges rate card/surcharges/calculator flows compared separately.
- Fixed: quick-view drawer (eye action) was missing on Coupons, Discounts, Flash Sales, Gift Cards, Email Marketing; FormDialog hid a field's hint while its error showed (original shows both); calculator selects use FldSelect with ids; crumbs, cnav labels and top-slot order as above.
- Shared changes: ListPage `crumb`, `groupTo`, `top` props (optional); FormDialog hint always rendered; moduleNav labels for payments/shipping/marketing.

## Final status (2026-11-30)
All stages S0–S12 done. Next.js phase, cleanup and final report: see `../nextjs/MIGRATION_PROGRESS.md`. Removed in cleanup: unused DataGrid wrapper, KpiTile, PagePlaceholder (+ router fallback), createCrudService, primeicons.

## Phase de test (2026-12-17)
The migration is over, so the project enters its test phase: an automated suite now covers the business logic, the shared components and the critical browser paths.

### Tooling
- `vitest` 5.1.2 + `@vitest/coverage-v8` + `jsdom` + `@testing-library/react` 16 + `@testing-library/jest-dom` + `@testing-library/user-event` for the unit and component tests.
- `@playwright/test` 1.66 with Chromium for the browser tests.
- `vitest.config.ts` (jsdom, `@` alias, setup file `tests/setup.ts`), `playwright.config.ts` (projects `chromium` 1440×900, `mobile` Pixel 5, `smoke-desktop` 1280×800 and `smoke-mobile` 375×667; Playwright starts the Vite dev server on port 3001 by itself), `tsconfig.test.json` for the typecheck of the tests.
- npm scripts: `test`, `test:watch`, `test:coverage`, `test:e2e`, `test:e2e:quick`, `test:e2e:smoke`, `test:e2e:ui`, `test:e2e:report`, `test:all`, `typecheck:tests`.

### Unit and component tests - 102 tests, all green
- `format`: Indian digit grouping, rupee amounts, short amounts (k/L/Cr), percentages, dates, "ago", plurals.
- `csv`: export (quoting, escaped quotes, formula guard) and reading (RFC 4180, CRLF, blank lines).
- `validation`: email pattern, password strength rules.
- `authStorage`: remembered session in localStorage vs plain sign-in in sessionStorage, clearing, broken payload.
- `authService`: sign-in, verification code, unlock, register, forgot/reset password (mock mode, fake clock).
- `formLogic`: initial values, type casting, field validation (required, email, bounds), whole-form validation.
- `shop`: seeded store, sequence helpers, slug, order transitions, refunds, revision and subscribers.
- `workflow`: actions offered per status, accept, payment (confirmed / declined), cancel (done / dialog closed), internal notes.
- `FormDialog`, `FldSelect`, `ListPage` (React Testing Library): form validation and returned values, dropdown behaviour, row rendering, tabs, search, row actions, quick view drawer.
- Line coverage of the folders under test (`src/utils`, `src/core/auth`, `src/core/api/services`, `src/core/data`, `src/components/engine`, `src/views/orders/shared`): 52%.

### Browser tests - 32 tests, all green (desktop and phone)
- `auth`: anonymous visitor sent to the sign-in page, invalid email, empty and wrong password, demo sign-in, session kept across two pages.
- `shell`: header, sidebar, breadcrumb, dark theme, sign out.
- `dashboard`: overview, classic dashboard and sales dashboard, each with no console error.
- `catalog`: product list, search, add-product form, quick view.
- `orders`: status tabs, search, accepting a new order, quick view drawer, full details page.
- `pos`: adding a product, taking a line out, refusing to charge without the cash received, receipt, search.
- `mobile` (Pixel 5): opening and closing the menu, no sideways scrolling, usable header.

### Smoke test over every route - 178 tests, all green
- `tests/e2e/smoke.spec.ts`: one test per route, and the list is read from `src/routes/all_routes.ts`, so a page is covered as soon as it enters the route map.
- Each route is checked for: the page really rendered (the React root holds content), the expected document title (`pageTitles`, completed with the record name on the detail pages), no 404 page, no error in the console, and no sideways scrolling.
- Two projects: `smoke-desktop` (1280×800, light theme) and `smoke-mobile` (375×667, dark theme, the session saved with `pos-theme=dark`).
- 89 routes x 2 configurations = 178 tests, 4.5 min on 6 workers. This takes over the one-off S6 smoke script: the same checks now run on every `npm run test:e2e`.
- The smoke run and the critical paths run one after the other (`test:e2e` chains `test:e2e:smoke` then `test:e2e:quick`): the product page seeds the whole catalogue on its first load and needs the CPU of the dev server to itself.

### Running them
```
npm test              # unit and component tests
npm run test:coverage # with the coverage report (coverage/index.html)
npm run test:e2e      # every browser test: the smoke run, then the critical paths
npm run test:e2e:quick # the critical paths only (32 tests)
npm run test:e2e:smoke # the smoke run over the 89 routes (178 tests)
npm run test:all      # unit, component and browser tests
```

### Continuous integration (2026-12-17)
- `.github/workflows/ci.yml` runs on every push, on every pull request and on demand, on Node 24 with the npm cache.
- Job `checks`: `npm ci`, typecheck of the app and of the tests, lint, production build, unit and component tests with the coverage report (uploaded as an artifact).
- Job `e2e` (only when `checks` passed): Chromium and its system dependencies (the browser is cached between two pushes), then `npm run test:e2e`; the HTML report and the Playwright artifacts are uploaded when the job fails.
- A new push on a branch cancels the run still going (`concurrency`).
- First run on `522lkia-ai/e-commerce`: green, 5 min 06 s (job `checks` 93 s, job `e2e` 207 s for the 211 Playwright tests), the coverage report uploaded as an artifact.

### Still not covered
- The smoke test proves a page renders, not that every button works: the deep flows are only automated for the critical paths (sign in, dashboard, catalogue, orders, POS).
- Pixel-level comparison with the original template.
- Real print dialogs, clipboard, drag with a real mouse.
- The CI runs on the sources as they are pushed: no nightly run and no test of the deployment itself.

## Parity audit vs Tailwind (2026-11-30, React, then synced to Next.js)
Six audits covered all 89 pages. Each compared the Tailwind original with React from fresh seed data, using text diffs of every page, tab, drawer, dialog, confirm, menu, empty state, validation message, toast and CSV. Group D's notes are in its own section.
- Shell, dashboards, auth, POS, AI: fixed notification menu state (badge, unread chip, mark read on open, persistence), menus closing on link click, Esc/focus handling, the search kbd caps and mobile search focus, mobile drawer Esc/focus, flyout positioning, the profile outlet line, the Classic order drawer markup (template `.drawer-root`), the dashboard breadcrumb crumb, register terms label spacing, OTP focus after a failure and missing checkbox ids.
- Catalog: grouped item dropdown in the Inventory Adjust/Transfer/PO dialogs (new `ItemSelect`, FldSelect supports `<optgroup>`); the Brand year error now stays until the next save.
- Orders/Customers: orders breadcrumb and pill icons, module crumb links (`groupTo`), group description max length 140, Order Details KPI animation.
- Payments/Shipping/Marketing: view-details drawer restored on 5 marketing pages, short breadcrumbs with links, refund order select placeholder, form hints shown together with errors, calculator selects, tracker and email blocks placed above the KPIs via a ListPage `top` slot.
- Reports, Store/CMS, Support, Access, Settings: no gaps.
- Approved: login opens prefilled with the demo credentials (user request).
- Decisions (2026-11-30, user): keep the eye icons on the Classic "preview" buttons (the original's clock script overwrites them with a date: template bug, not copied); the Blank page follows the global theme (the original defaults it to dark); Overview/Classic info toasts now show the check icon as in the original (`notify.*(msg, detail, { icon })`).
- Next.js: all fixes synced, so the Next.js and React `src` trees are identical apart from Next-specific files. Both builds pass with 0 lint errors.

- 2026-12-17: test phase opened. Vitest + React Testing Library (102 unit and component tests) and Playwright (32 browser tests on desktop and phone) added, with their config, npm scripts and a typecheck of the tests.
- 2026-12-17: the one-off S6 smoke script is replaced by a Playwright smoke run over all 89 routes, on desktop light (1280×800) and phone dark (375×667): 178 tests, all green. The route list is read from `all_routes.ts`, so a new page is covered as soon as it enters the map.
- 2026-12-17: GitHub Actions workflow added (`.github/workflows/ci.yml`): typecheck, lint, build, unit tests and browser tests on every push.
- 2026-12-17: first GitHub Actions run green on `522lkia-ai/e-commerce` (run #1, 5 min 06 s): the checks job passed in 93 s, the browser job in 207 s for the 211 Playwright tests, and the coverage report was uploaded as an artifact. The workflow needed no change to pass.
- 2026-11-30: vite.config.ts filters Rolldown's MODULE_LEVEL_DIRECTIVE warning for "use no memo" only. The React Compiler has already applied the opt-out per file (checked: opted-out views compile without the compiler runtime). The Next.js build does not emit this warning.
