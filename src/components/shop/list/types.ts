import type { ReactNode } from "react";
import type { RouteKey } from "@/routes/all_routes";
import type { ModuleGroupKey } from "@/utils/moduleNav";
import type { Kpi } from "@/components/ui/KpiCards";
import type { ConfirmOptions } from "@/components/prime/ConfirmBox";
import type { FormField, FormPrompt, FormValues } from "../FormDialog";

export type ToastTone = "success" | "danger" | "warning" | "info";
/** Row identity helper type: every list row is a plain object keyed by `id` (or the `id` prop). */
export type Row = object;

/** `[value, label]` pairs, or plain strings for value === label. */
export type Opts = (string | readonly [string, string])[];

/** Status tab: `[key, label, predicate]`. An "All" tab is added in front when missing. */
export type TabSpec<R> = readonly [key: string, label: string, test: (r: R) => boolean];

export interface FilterSpec<R> {
  /** Also the URL param name (?id=value). */
  id: string;
  label: string;
  /** Text of the empty option ("All zones"). Default "All". */
  all?: string;
  options: Opts | (() => Opts);
  test: (r: R, value: string) => boolean;
}

export interface Column<R> {
  /** Header; use a string if you want the default detail drawer to label the row with it. */
  h?: ReactNode;
  /** Class for the <th> and <td>, e.g. "num" or "w-10". */
  cls?: string;
  render: (r: R, api: ListApi<R>) => ReactNode;
}

export interface RowAction<R> {
  id: string;
  icon: string;
  label: string;
  danger?: boolean;
  /** Draws a labelled soft button instead of an icon button. */
  primary?: boolean;
  /** Only show for rows where this is true. */
  when?: (r: R) => boolean;
  /** Renders a router link (internal path) instead of a button. */
  href?: (r: R) => string;
  run?: (r: R, api: ListApi<R>) => void | Promise<void>;
}

export interface DetailSpec {
  thumb?: ReactNode;
  title: string;
  sub?: string;
  /** Drawer body (use Section, DefList, Metric, Timeline ... from "@/components/shop"). */
  body: ReactNode;
  /** Drawer footer; buttons call `api.run("actionId", row)`. */
  foot?: ReactNode;
}

export interface FormSpec<R> {
  title: (r: R | null) => string;
  sub?: (r: R | null) => string;
  icon?: string;
  tone?: string;
  size?: "sm" | "lg";
  note?: ReactNode;
  /** Label of the submit button when adding ("Add coupon"). Default `Add ${noun}`. Editing always says "Save changes". */
  add?: string;
  /** Hide the edit action for rows where this returns false. */
  canEdit?: (r: R) => boolean;
  fields: FormField[] | ((r: R | null) => FormField[]);
  /** Initial values when adding. */
  defaults?: () => FormValues;
  /** Initial values when editing. */
  toValues: (r: R) => FormValues;
  validate?: (vals: FormValues, r: R | null) => Record<string, string | undefined | void | null> | void | null;
  /** Apply the values to the store. Return a toast message, or `false` to keep the dialog flow without a toast/refresh. */
  save: (vals: FormValues, r: R | null, api: ListApi<R>) => string | false | void;
}

export interface DeleteSpec<R> {
  title: (r: R) => string;
  message?: (r: R) => string;
  /** Confirm button label (default "Delete"). */
  confirm?: string;
  /** Hide the delete action for rows where this returns false. */
  when?: (r: R) => boolean;
  /** Return a reason to refuse the delete (shown as a warning toast). */
  block?: (r: R) => string | false | null | undefined;
  run: (r: R, api: ListApi<R>) => string | void;
}

export interface BulkSpec<R> {
  id: string;
  label: string;
  icon?: string;
  danger?: boolean;
  /** Draws a dropdown (`label` is its placeholder) instead of a button; `run` gets the picked value. */
  options?: [string, string][];
  confirm?: (rows: R[]) => { title: string; message?: string; confirm?: string };
  run: (rows: R[], value: string | undefined, api: ListApi<R>) => string | void;
}

export interface CsvSpec<R> {
  file: string;
  head: string[];
  row: (r: R) => (string | number | boolean | null | undefined)[];
}

export interface EmptySpec { icon?: string; title?: string; text?: string }

export interface ListState {
  q: string;
  tab: string;
  sort: string;
  f: Record<string, string>;
  page: number;
  per: number;
  view: "table" | "cards";
}

/** Handed to every callback. */
export interface ListApi<R> {
  /** After a change: saves the store, shows a toast (when msg), refreshes. This is what edit/delete/bulk handlers do automatically. */
  done: (msg?: string, tone?: ToastTone) => void;
  toast: (msg: string, tone?: ToastTone) => void;
  /** Re-render the page (use after changing data held outside the shop store). */
  refresh: () => void;
  state: ListState;
  /** The current (unfiltered) rows. */
  rows: () => R[];
  /** Modal form prompt (see FormDialog). Resolves to values or null. */
  form: (spec: FormPrompt, initial?: FormValues) => Promise<FormValues | null>;
  confirm: (o: ConfirmOptions) => Promise<boolean>;
  openDrawer: (id: string | number) => void;
  closeDrawer: () => void;
  /** Open the add form (no id) or the edit form for a row. */
  edit: (id?: string | number) => void;
  /** Run a row action (also "view" | "edit" | "del") for a row. */
  run: (actionId: string, r: R) => void | Promise<void>;
  /** Drive the list from anywhere in a cell/KPI: switch tab, set a filter, set the search text. */
  setTab: (key: string) => void;
  setFilter: (id: string, value: string) => void;
  setQuery: (q: string) => void;
  clearFilters: () => void;
}

export interface ListPageProps<R extends Row> {
  /* ---- hero (see src/components/module/ModuleHero) ---- */
  /** Module whose pills show in the hero. */
  group: ModuleGroupKey;
  /** Route key of this page (its pill is marked current). */
  current: RouteKey;
  /** Hero title; the last word is drawn gold. */
  title: string;
  description: string;
  icon: string;
  /** Extra hero buttons, shown before Export / Add. */
  heroActions?: ReactNode;
  /** Last breadcrumb label (default: the title) and the route the module crumb links to (see ModuleHero). */
  crumb?: string;
  groupTo?: RouteKey;

  /* ---- identity ---- */
  /** Storage key for the table/cards view choice (`shop:<pageKey>:view`). The original cfg.key. */
  pageKey: string;
  /** Singular ("order") and plural ("orders") nouns used in notes, empty states, toasts. */
  noun?: string;
  nouns?: string;
  /** Property holding the row id. Default "id". */
  id?: string;

  /* ---- data ---- */
  /** Current records, already enriched. Called on every render. */
  rows: () => R[];
  kpis?: (all: R[]) => Kpi[];
  tabs?: TabSpec<R>[];
  /** Initially selected tab (default "all"). */
  tab?: string;
  filters?: FilterSpec<R>[];
  /** key -> [label, compare]. The first entry is the default sort. */
  sorts: Record<string, readonly [label: string, compare: (a: R, b: R) => number]>;
  search: (r: R) => string;
  searchPlaceholder?: string;
  per?: number;

  /* ---- layout: give `columns` for a table, `card` for a card grid, or both for a view toggle ---- */
  columns?: Column<R>[];
  /** Minimum table width (CSS), default "52rem". */
  minWidth?: string;
  /** `actions` is the row's action buttons, ready to drop inside the card. */
  card?: (r: R, actions: ReactNode, api: ListApi<R>) => ReactNode;
  cardGrid?: string;

  /* ---- behaviour ---- */
  actions?: RowAction<R>[];
  /** Quick-view drawer. Omit for a default drawer built from the columns; `false` removes the eye action. */
  detail?: ((r: R, api: ListApi<R>) => DetailSpec) | false;
  form?: FormSpec<R>;
  del?: DeleteSpec<R>;
  bulk?: BulkSpec<R>[];
  csv?: CsvSpec<R>;
  empty?: EmptySpec;
  /** Label of the hero Add button (default `Add ${noun}`). */
  addLabel?: string;
  /** Extra blocks between the KPI row and the list, and after the list. */
  above?: ReactNode | ((api: ListApi<R>) => ReactNode);
  /** Block between the hero and the KPI row. */
  top?: ReactNode | ((api: ListApi<R>) => ReactNode);
  below?: ReactNode | ((api: ListApi<R>) => ReactNode);
  /** Called once after mount, and after every render, respectively. */
  onInit?: (api: ListApi<R>) => void;
  afterRender?: (api: ListApi<R>) => void;
}
