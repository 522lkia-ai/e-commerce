import { describe, it, expect } from "vitest";
import { parseCSV, toCSV } from "@/utils/csv";

describe("toCSV", () => {
  it("joins the cells with commas and the rows with newlines", () => {
    expect(toCSV([["a", "b"], ["c", "d"]])).toBe("a,b\nc,d");
  });

  it("quotes the cells that hold a comma, a quote or a newline", () => {
    expect(toCSV([["a,b"]])).toBe('"a,b"');
    expect(toCSV([['say "hi"']])).toBe('"say ""hi"""');
    expect(toCSV([["line\nbreak"]])).toBe('"line\nbreak"');
  });

  it("keeps a spreadsheet from running a cell as a formula", () => {
    expect(toCSV([["=1+1"]])).toBe("'=1+1");
    expect(toCSV([["+1"]])).toBe("'+1");
    expect(toCSV([["-1"]])).toBe("'-1");
    expect(toCSV([["@x"]])).toBe("'@x");
  });

  it("writes empty cells as empty strings", () => {
    expect(toCSV([[null, undefined, ""]])).toBe(",,");
  });
});

describe("parseCSV", () => {
  it("reads plain rows", () => {
    expect(parseCSV("a,b\nc,d")).toEqual([["a", "b"], ["c", "d"]]);
  });

  it("keeps quoted commas and escaped quotes", () => {
    expect(parseCSV('a,"b,c",d')).toEqual([["a", "b,c", "d"]]);
    expect(parseCSV('"say ""hi"""')).toEqual([['say "hi"']]);
  });

  it("handles CRLF line endings", () => {
    expect(parseCSV("a,b\r\nc,d")).toEqual([["a", "b"], ["c", "d"]]);
  });

  it("skips the blank lines", () => {
    expect(parseCSV("a,b\n\n\nc,d")).toEqual([["a", "b"], ["c", "d"]]);
  });

  it("returns nothing for an empty file", () => {
    expect(parseCSV("")).toEqual([]);
  });
});
