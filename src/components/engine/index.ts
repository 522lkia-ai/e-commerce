/**
 * Module page engine (React port of `M_modules_engine`): list/CRUD pages, settings forms and custom pages built from
 * small typed configs, matching the template's look. Used by Store Management, and next by Support, Access and Settings.
 *   EngineListPage  (EngineListPage.tsx)  listPage(cfg)
 *   SettingsPage    (SettingsPage.tsx)    settingsPage(cfg)
 *   CustomPage      (CustomPage.tsx)      customPage(cfg) + useRevision()
 *   EngineShell     (EngineShell.tsx)     shell(): hero + module pills
 *   fields          (fields.tsx)          FieldControl, SwitchRow
 *   formLogic       (formLogic.ts)        toRaw, readFields, validateFields, fieldError, focusFirstError, optPairs
 *   helpers         (helpers.tsx)         Pill, Person, Avatar, CellTitle, IconTile, Chip, Sub, Block, EngineCard, charts
 *   util            (util.ts)             toast, wave, initials
 *   types           (types.ts)            Field, ListConfig, SettingsConfig, ListApi …
 * Dashboard/report pages (dashPage) already exist as components/module/DashPage.
 */
export { default as EngineListPage } from "./EngineListPage";
export { default as SettingsPage } from "./SettingsPage";
export { default as CustomPage } from "./CustomPage";
export { useRevision } from "./useRevision";
export { default as EngineShell, HeroActions } from "./EngineShell";
export { default as EngineForm } from "./EngineForm";
export * from "./fields";
export * from "./formLogic";
export * from "./helpers";
export * from "./util";
export type * from "./types";
