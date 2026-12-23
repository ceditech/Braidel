import assert from "node:assert/strict";
import { test } from "node:test";
import { decideClerkLink, type ClerkLinkInput } from "@/lib/clerk-link-domain";

const live = { clerkId: "user_old", deletedAt: null };
const decide = (emailVerified: boolean, existingByEmail: ClerkLinkInput["existingByEmail"]) =>
  decideClerkLink({ incomingClerkId: "user_new", emailVerified, existingByEmail });

test("inserts when the email is unused", () => {
  assert.equal(decide(true, null), "insert");
});

test("recognises the same identity", () => {
  assert.equal(decide(false, { clerkId: "user_new", deletedAt: null }), "same_identity");
});

test("links only a verified email on a live row", () => {
  assert.equal(decide(true, live), "link");
  assert.equal(decide(false, live), "conflict");
  assert.equal(decide(true, { ...live, deletedAt: new Date() }), "conflict");
});
