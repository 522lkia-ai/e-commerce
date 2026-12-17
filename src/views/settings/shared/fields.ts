/* Field shorthands and validators of `M_modules_pages_settings` (F, T, E, N, S, W, M, P, urlOk, reqIf). */
import type { Field, FieldOptions, FieldType, FieldValue, Values } from "@/components/engine";

type Opts = Omit<Field, "name" | "label" | "type">;

export const F = (name: string, label: string, type: FieldType, o: Opts = {}): Field => ({ name, label, type, ...o });
export const T = (n: string, l: string, o?: Opts) => F(n, l, "text", o);
export const E = (n: string, l: string, o?: Opts) => F(n, l, "email", o);
export const N = (n: string, l: string, o?: Opts) => F(n, l, "number", o);
export const S = (n: string, l: string, options: FieldOptions, o?: Opts) => F(n, l, "select", { options, ...o });
export const W = (n: string, l: string, o?: Opts) => F(n, l, "switch", o);
export const M = (n: string, l: string, o?: Opts) => F(n, l, "money", o);
export const P = (n: string, l: string, o?: Opts) => F(n, l, "password", o);

export const urlOk = (v: FieldValue): string => (v && !/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(String(v)) ? "Start with http:// or https:// and use a full domain." : "");
export const reqIf = (flag: string, msg: string) => (v: FieldValue, vals: Values): string => (vals[flag] && !v ? msg : "");
