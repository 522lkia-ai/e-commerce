import { describe, it, expect } from "vitest";
import { fieldError, optPairs, readFields, toRaw, validateFields } from "@/components/engine/formLogic";
import type { Field } from "@/components/engine/types";

const fields: Field[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "qty", label: "Quantity", type: "number", min: 1, max: 10 },
  { name: "amount", label: "Amount", type: "money" },
  { name: "active", label: "Active", type: "switch", default: true },
  { name: "kind", label: "Kind", type: "select", options: ["a", ["b", "Label B"]] },
];

describe("optPairs", () => {
  it("turns plain strings and pairs into value/label pairs", () => {
    expect(optPairs(["a", ["b", "Label B"]])).toEqual([["a", "a"], ["b", "Label B"]]);
  });

  it("copes with no options at all", () => {
    expect(optPairs(undefined)).toEqual([]);
  });
});

describe("toRaw", () => {
  it("reads the record first, then the defaults, then the field default", () => {
    const raw = toRaw(fields, { name: "Ada" }, { email: "ada@example.com" });
    expect(raw.name).toBe("Ada");
    expect(raw.email).toBe("ada@example.com");
    expect(raw.qty).toBe("");
    expect(raw.active).toBe(true);
  });

  it("keeps a switch as a boolean", () => {
    expect(toRaw(fields, { active: false }).active).toBe(false);
  });

  it("falls back to the first option when the stored value matches none", () => {
    expect(toRaw(fields, { kind: "zzz" }).kind).toBe("a");
  });
});

describe("readFields", () => {
  it("casts every value to the type of its field", () => {
    const vals = readFields(fields, {
      name: "  Ada  ",
      email: "ada@example.com",
      qty: "3",
      amount: "",
      active: true,
      kind: "b",
    });
    expect(vals.name).toBe("Ada");
    expect(vals.qty).toBe(3);
    expect(vals.amount).toBe("");
    expect(vals.active).toBe(true);
    expect(vals.kind).toBe("b");
  });

  it("reads a missing field as an empty value", () => {
    expect(readFields(fields, {}).name).toBe("");
  });
});

describe("fieldError", () => {
  it("asks for the required fields", () => {
    expect(fieldError(fields[0], "", {})).toBe("Name is required.");
  });

  it("checks the email format", () => {
    expect(fieldError(fields[1], "nope", {})).toBe("Enter a valid email address.");
    expect(fieldError(fields[1], "ada@example.com", {})).toBe("");
  });

  it("keeps a number inside its bounds", () => {
    expect(fieldError(fields[2], "0", {})).toBe("Enter a value between 1 and 10.");
    expect(fieldError(fields[2], "20", {})).toBe("Enter a value between 1 and 10.");
    expect(fieldError(fields[2], "5", {})).toBe("");
  });

  it("refuses a negative amount", () => {
    expect(fieldError(fields[3], "-5", {})).toBe("Enter a valid amount.");
  });

  it("never blocks a switch", () => {
    expect(fieldError(fields[4], false, {})).toBe("");
  });

  it("uses the extra rule of the field when there is one", () => {
    const f: Field = { name: "code", label: "Code", type: "text", validate: (v) => (v === "taken" ? "This code is taken." : "") };
    expect(fieldError(f, "taken", {})).toBe("This code is taken.");
    expect(fieldError(f, "free", {})).toBe("");
  });
});

describe("validateFields", () => {
  it("reports every invalid field at once", () => {
    const res = validateFields(fields, { name: "", email: "bad", qty: "99" });
    expect(res.ok).toBe(false);
    expect(res.errors.name).toBe("Name is required.");
    expect(res.errors.email).toBe("Enter a valid email address.");
    expect(res.errors.qty).toBe("Enter a value between 1 and 10.");
  });

  it("passes a valid form and returns the typed values", () => {
    const res = validateFields(fields, { name: "Ada", email: "ada@example.com", qty: "5" });
    expect(res.ok).toBe(true);
    expect(res.errors).toEqual({});
    expect(res.vals.qty).toBe(5);
  });
});
