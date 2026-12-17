type Cell = string | number | boolean | null | undefined;

export function toCSV(rows: Cell[][]): string {
  return rows
    .map((r) =>
      r
        .map((c) => {
          let s = String(c ?? "");
          // keep spreadsheets from running cell text as a formula
          if (typeof c === "string" && /^[=+\-@]/.test(s)) s = "'" + s;
          return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        })
        .join(","),
    )
    .join("\n");
}

export function download(filename: string, text: string, mime = "text/csv;charset=utf-8"): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: mime }));
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

/** Minimal RFC 4180 parser: quoted fields, escaped quotes, CRLF. Returns an array of rows. */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  const endRow = () => {
    row.push(cur);
    cur = "";
    if (row.some((x) => x.trim())) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else cur += c;
  }
  endRow();
  return rows;
}
