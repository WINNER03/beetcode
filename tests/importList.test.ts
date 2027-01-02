// Unit tests for pasting company lists on /admin/companies. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCompanyList, slugify } from "../src/lib/study/importList.ts";

const PROBLEMS = [
  { slug: "two-sum", title: "Two Sum" },
  { slug: "valid-parentheses", title: "Valid Parentheses" },
  { slug: "valid-word-abbreviation", title: "Valid Word Abbreviation" },
  { slug: "kth-largest-element-in-an-array", title: "Kth Largest Element in an Array" },
  { slug: "powx-n", title: "Pow(x, n)" },
];

// The way a question list looks when copied from a browser
const PASTE = `1. Two Sum
58.3%
Easy

20. Valid Parentheses
45.6%
Easy

1762. Buildings With an Ocean View
80.9%
Med.

408. Valid Word Abbreviation
37.0%
Easy

↑5
215. Kth Largest Element in an Array
69.6%
Med.

New
2060. Check if an Original String Exists Given Two Encoded Strings
65.5%
Hard

1. Two Sum
58.3%
Easy`;

test("slugify follows the usual problem slug rules", () => {
  assert.equal(slugify("Two Sum"), "two-sum");
  assert.equal(slugify("Pow(x, n)"), "powx-n");
  assert.equal(slugify("Pascal's Triangle"), "pascals-triangle");
  assert.equal(slugify("Two Sum II - Input Array Is Sorted"), "two-sum-ii-input-array-is-sorted");
});

test("a copied list keeps the order, skips the noise, and flags problems Beetcode lacks", () => {
  const r = parseCompanyList(PASTE, PROBLEMS);
  assert.deepEqual(r.items.map((i) => i.slug), [
    "two-sum", "valid-parentheses", "buildings-with-an-ocean-view", "valid-word-abbreviation",
    "kth-largest-element-in-an-array", "check-if-an-original-string-exists-given-two-encoded-strings",
  ]);
  assert.equal(r.duplicates, 1);
  assert.deepEqual(r.items.filter((i) => !i.onBeetcode).map((i) => i.n), [1762, 2060]);
  assert.equal(r.items[0].n, 1);
});

test("links, slugs, one-line rows and titles that differ only in punctuation", () => {
  const r = parseCompanyList([
    "https://leetcode.com/problems/two-sum/description/",
    "valid-parentheses",
    "50. Pow(x, n)   37.2%   Med.",
    "some random words",
    "",
  ].join("\n"), PROBLEMS);
  assert.deepEqual(r.items.map((i) => [i.slug, i.onBeetcode]), [["two-sum", true], ["valid-parentheses", true], ["powx-n", true]]);
  assert.equal(parseCompanyList("", PROBLEMS).items.length, 0);
});
