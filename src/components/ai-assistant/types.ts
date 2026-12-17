/* Dreams AI reply model. logic.ts builds replies as plain data (JSON-safe, so the chat survives page moves in
   sessionStorage); ReplyView.tsx renders them as React nodes with the template's .aib-* markup. No HTML strings. */

/** Rich text: plain strings and bold runs. */
export type Inline = string | { b: string };
export type Rich = Inline[];

export type PillKind = "out" | "low" | "ok" | "info";
export interface Pill { kind: PillKind; text: string }

/** A thumbnail: the image when there is one, else a toned icon tile. */
export interface Media { src: string; round?: boolean; icon: string; tone: string }

export interface RowData {
  href?: string;
  rank?: number;
  media: Media;
  title: string;
  sub?: string;
  end?: string | Pill;
}

export interface CtaData { href: string; label: string; icon: string }

export type Block =
  | { t: "lead"; r: Rich }
  | { t: "help"; items: { icon: string; text: string }[] }
  | { t: "stats"; items: { label: string; value: string; d: number | null }[] }
  | { t: "bars"; days: { title: string; h: number; label: string; peak: boolean }[] }
  | { t: "sub"; text: string }
  | { t: "list"; rows: RowData[] }
  | { t: "more"; text: string }
  | { t: "cta"; cta: CtaData }
  | { t: "ctas"; items: CtaData[] }
  | { t: "tiles"; items: { href: string; icon: string; tone: string; n: string; label: string }[] }
  | { t: "prod"; media: Media; name: string; meta: string; pill: Pill }
  | { t: "outlets"; items: { icon: string; name: string; n: string; w: number }[] }
  | { t: "order"; id: string; pill: Pill; rows: RowData[]; more?: string; pay: string; total: string };

/** [chip label, question it asks] */
export type Chip = [string, string];

export interface Reply { rich?: boolean; blocks: Block[]; chips?: Chip[] }

export type Msg =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "bot"; reply: Reply; time: string };
