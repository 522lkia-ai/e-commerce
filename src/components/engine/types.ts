/**
 * Shared types of the module page engine (React port of `M_modules_engine` in the template's script.js).
 * See EngineListPage.tsx, SettingsPage.tsx, CustomPage.tsx and fields.tsx for the components that use them.
 */
import type { ReactNode } from "react";
import type { RouteKey } from "@/routes/all_routes";
import type { ModuleGroupKey } from "@/utils/moduleNav";
import type { Kpi } from "@/components/ui/KpiCards";
import type { ConfirmOptions } from "@/components/prime/ConfirmBox";

export type { Kpi };

/* ------------------------------------------------------------------ fields */

export type FieldType =
  | "text" | "email" | "tel" | "url" | "number" | "money" | "date" | "time"
  | "select" | "textarea" | "switch" | "color" | "password";

/** A read field value: switch -> boolean, number/money -> number or "" when empty, everything else -> trimmed string. */
export type FieldValue = string | number | boolean;
export type Values = Record<string, FieldValue>;

/** `["a", "b"]` (value = label) or `[["v", "Label"], …]`. */
export type FieldOptions = readonly (string | readonly [string, string])[];

export interface Field {
  /** Property name in the record / settings object. */
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: FieldOptions;
  /** Initial value when the record/settings object has none. */
  default?: FieldValue;
  placeholder?: string;
  hint?: string;
  /** Small grey text after the label. */
  small?: string;
  /** number/money: lower bound. */
  min?: number;
  /** number: upper bound; text/textarea: maxlength (textarea default 500). */
  max?: number;
  step?: number | string;
  /** textarea rows (default 3). */
  rows?: number;
  /** 2 = spans both columns of the two-column grid. */
  col?: 1 | 2;
  /** Extra rule, run after the built-in checks. Return an error message or "" / nothing. */
  validate?: (value: FieldValue, values: Values) => string | void | null | undefined;
}

/* ------------------------------------------------------------------ hero */

export interface HeroAction {
  /** Button id becomes `act-<id>`. */
  id?: string;
  /** Internal route path: renders a router link instead of a button. */
  href?: string;
  label: string;
  icon: string;
  primary?: boolean;
  /** Click handler (list pages pass the list api; return false to skip the refresh). */
  run?: () => void | false;
}

export interface ShellProps {
  group: ModuleGroupKey;
  /** Route key of this page (its .cnav pill is marked current). */
  current: RouteKey;
  title: string;
  desc: string;
  /** Hero icon; defaults to the group icon. */
  icon?: string;
}

/* ------------------------------------------------------------------ list page */

export type ToastTone = "success" | "info" | "warning" | "danger";
export type EngineRow = { id: string; createdAt?: string };
export type Cell = string | number | boolean | null | undefined;

export interface ListState {
  q: string;
  tab: string;
  filters: Record<number, string>;
  sort: string;
  page: number;
  per: number;
}

export interface ListApi<R extends EngineRow> {
  /** Re-render KPIs, tabs and the list. */
  refresh: () => void;
  /** Persist the collection (toasts when browser storage is full). */
  save: () => void;
  /** The live collection (mutate in place, then save()). */
  rows: R[];
  toast: (msg: string, tone?: ToastTone) => void;
  confirmBox: (o: ConfirmOptions) => Promise<boolean>;
  /** Open the add form (no row) or the edit form. */
  openForm: (row?: R) => void;
  openDetail: (row: R) => void;
  closeDetail: () => void;
  state: ListState;
}

export interface CellCtx<R extends EngineRow> {
  /** Wraps the cell content in the drawer button (cfg.detail) or a router link (cfg.detailHref). */
  link: (row: R, inner: ReactNode) => ReactNode;
  api: ListApi<R>;
}

export interface ColumnDef<R extends EngineRow> {
  label: string;
  /** Plain value column (when no `cell`). */
  key?: keyof R & string;
  /** Right-aligned numeric column. */
  num?: boolean;
  cell?: (row: R, ctx: CellCtx<R>) => ReactNode;
}

export type TabDef<R> = readonly [key: string, label: string, test: (r: R) => boolean];
export type SortDef<R> = readonly [key: string, label: string, compare: (a: R, b: R) => number];

export interface FilterDef<R> {
  /** Row property compared with the picked value (or use `get`). */
  key?: keyof R & string;
  /** Text of the empty option, e.g. "All placements". */
  label: string;
  options: FieldOptions;
  get?: (r: R) => unknown;
}

export interface ActionDef<R extends EngineRow> {
  id: string;
  icon: string;
  label: string;
  show?: (r: R) => boolean;
  /** Mutate the row; the engine saves and refreshes afterwards unless this returns false. */
  run: (r: R, api: ListApi<R>) => void | false | Promise<void | false>;
}

export interface BulkDef<R extends EngineRow> {
  id: string;
  label: string;
  icon: string;
  /** Merged into each selected row. */
  set?: Partial<R>;
  run?: (r: R, api: ListApi<R>) => void;
}

export interface FormDef {
  /** Add dialog title (default `Add <singular>`). */
  title?: string;
  /** Edit dialog title (default `Edit <singular>`). */
  editTitle?: string;
  sub?: string;
  /** 44rem dialog instead of 34rem. */
  wide?: boolean;
  /** Submit label when adding (default "Create"). */
  submit?: string;
  fields: Field[];
}

/** Drag-and-drop reordering of rows (HTML5 DnD on the table rows). */
export interface ReorderDef<R extends EngineRow> {
  /** Numeric position property, 1-based. */
  field: keyof R & string;
  /** Rows only move within the same scope (e.g. header vs footer menu). */
  scope?: (r: R) => string;
  /** Sort key under which dragging is enabled (search and filters must be empty). */
  sort: string;
  /** Name used in the toast. */
  label: (r: R) => string;
}

export type ListHeroAction<R extends EngineRow> = Omit<HeroAction, "run"> & { run?: (api: ListApi<R>) => void | false };

export interface ListConfig<R extends EngineRow> extends ShellProps {
  /** mstore collection name (localStorage key `dreams-pos:mod:<key>`). */
  key: string;
  seed: () => R[];
  idPrefix?: string;
  idStart?: number;
  /** Noun: "banner" -> "Add banner", "Search banners…", "3 banners deleted". */
  singular?: string;
  /** Icon tile tone in the form dialog head. */
  tone?: string;
  /** Permanent filter (e.g. only pending rows). */
  base?: (r: R) => boolean;
  /** Merged into new rows (and used as initial form values). */
  defaults?: Partial<R>;
  kpis?: (rows: R[]) => Kpi[];
  tabs?: TabDef<R>[];
  filters?: FilterDef<R>[];
  /** Property names to search, or a function returning the text. Default ["id"]. */
  search?: (keyof R & string)[] | ((r: R) => string);
  /** First is the default. */
  sorts?: SortDef<R>[];
  columns: ColumnDef<R>[];
  /** Detail drawer body. */
  detail?: (r: R, api: ListApi<R>) => ReactNode;
  detailTitle?: (r: R) => string;
  /** Link the first column to a page instead of the drawer. */
  detailHref?: (r: R) => string;
  form?: FormDef;
  /** Runs before the row is saved (isNew: true before it is added). */
  onSave?: (r: R, isNew: boolean, api: ListApi<R>) => void;
  actions?: ActionDef<R>[];
  bulk?: BulkDef<R>[];
  canDelete?: boolean;
  canCreate?: boolean;
  /** false hides the checkbox column and bulk bar. */
  select?: boolean;
  /** Page size (default 10). */
  per?: number;
  /** Table min width in rem (default 52). */
  minWidth?: number;
  /** Hero Add button text (default `Add <singular>`). */
  addLabel?: string;
  /** CSV columns, or false for no Export button. Default: ID + every form field. */
  export?: readonly (readonly [header: string, get: (r: R) => Cell])[] | false;
  /** Extra hero buttons before Export / Add; `run(api)` refreshes the page afterwards unless it returns false. */
  heroActions?: ListHeroAction<R>[];
  reorder?: ReorderDef<R>;
}

/* ------------------------------------------------------------------ settings page */

export interface SettingsSection {
  title: string;
  desc?: string;
  icon?: string;
  tone?: string;
  /** 1 = single column grid. */
  cols?: 1 | 2;
  fields: Field[];
}

export interface SettingsConfig extends ShellProps {
  /** mstore settings name (localStorage key `dreams-pos:mod:s:<key>`). */
  key: string;
  sections: SettingsSection[];
  heroActions?: HeroAction[];
  /** Runs after the values are merged into the store, before it is persisted. */
  onSave?: (store: Values) => void;
}
