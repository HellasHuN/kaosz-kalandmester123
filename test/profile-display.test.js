import assert from "node:assert/strict";
import test from "node:test";
import { readProfile } from "../src/characterProfile.js";

test("a hivatás a régi karakteradatokból is olvasható, és törölhető", () => {
  assert.equal(readProfile({ occupation: "Vadász" }).profession, "Vadász");
  assert.equal(readProfile({ profession: "Vadász", profile: { profession: "" } }).profession, "");
});
