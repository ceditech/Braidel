import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeSectionValue } from "@/lib/cms-sanitize";
import type { CmsSectionSchema } from "@/lib/cms-domain";

const text: CmsSectionSchema = { key: "t", label: "T", rootKind: "text" };
const list: CmsSectionSchema = {
  key: "l",
  label: "L",
  rootKind: "list",
  itemLabel: "Item",
  itemFields: [
    { kind: "text", key: "title", label: "Title" },
    { kind: "select", key: "tone", label: "Tone", options: ["calm", "bold"] },
    { kind: "object", key: "cta", label: "CTA", fields: [{ kind: "text", key: "href", label: "Link" }] },
  ],
};

test("rejects wrong types and over-long values", () => {
  assert.equal(sanitizeSectionValue(text, "ok"), "ok");
  assert.equal(sanitizeSectionValue(text, 5), null);
  assert.equal(sanitizeSectionValue(text, "x".repeat(4001)), null);
  assert.equal(sanitizeSectionValue(list, "not a list"), null);
  assert.equal(sanitizeSectionValue(list, ["not an object"]), null);
  assert.equal(sanitizeSectionValue(list, Array.from({ length: 41 }, () => ({}))), null);
});

test("strips unknown fields and fills safe defaults", () => {
  assert.deepEqual(sanitizeSectionValue(list, [{ title: "Hi", tone: "loud", extra: "<script>" }]), [
    { title: "Hi", tone: "calm", cta: { href: "" } },
  ]);
});

test("caps long field text and validates string lists", () => {
  const [item] = sanitizeSectionValue(list, [{ title: "y".repeat(5000) }]) as { title: string }[];
  assert.equal(item.title.length, 4000);
  const strings: CmsSectionSchema = { key: "s", label: "S", rootKind: "stringList", itemLabel: "Line" };
  assert.deepEqual(sanitizeSectionValue(strings, ["a", "b"]), ["a", "b"]);
  assert.equal(sanitizeSectionValue(strings, ["a", 2]), null);
});
