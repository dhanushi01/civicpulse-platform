import assert from "node:assert/strict";
import test from "node:test";
import { canTransitionReport } from "./reportWorkflow";

test("administrators can review, assign, close resolved, and reopen reports", () => {
  assert.equal(canTransitionReport("submitted", "under_review", "administrator"), true);
  assert.equal(canTransitionReport("under_review", "assigned", "administrator"), true);
  assert.equal(canTransitionReport("resolved", "closed", "administrator"), true);
  assert.equal(canTransitionReport("resolved", "in_progress", "administrator"), true);
});

test("field officers can only progress assigned reports through resolution", () => {
  assert.equal(canTransitionReport("assigned", "in_progress", "field_officer"), true);
  assert.equal(canTransitionReport("in_progress", "resolved", "field_officer"), true);
  assert.equal(canTransitionReport("submitted", "resolved", "field_officer"), false);
  assert.equal(canTransitionReport("resolved", "closed", "field_officer"), false);
});

test("citizens cannot change report lifecycle state", () => {
  assert.equal(canTransitionReport("submitted", "under_review", "citizen"), false);
});
