import { test } from "node:test";
import assert from "node:assert/strict";
import { puzzleIndex, normalize, isCorrect, hintsFor, shareText, initials } from "../js/game.js";

const p = { date: "2017-07-06", answer: "Paul George", position: "Forward", note: "4x All-Star at the time of the trade" };

test("puzzleIndex counts UTC days from launch", () => {
  assert.equal(puzzleIndex(new Date("2026-12-01T00:00:00Z")), 0);
  assert.equal(puzzleIndex(new Date("2026-12-03T23:59:00Z")), 2);
  assert.equal(puzzleIndex(new Date("2026-11-30T23:59:00Z")), 0); // before launch clamps to 0
});

test("normalize strips accents and punctuation", () => {
  assert.equal(normalize("  Luka   Dončić "), "luka doncic");
  assert.equal(normalize("Shaquille O'Neal"), "shaquille oneal");
  assert.equal(normalize("Nikola Jokić"), "nikola jokic");
});

test("isCorrect is accent and case insensitive", () => {
  assert.ok(isCorrect("luka doncic", "Luka Dončić"));
  assert.ok(!isCorrect("Luka", "Luka Dončić"));
  assert.ok(isCorrect("Jimmy Butler", "Jimmy Butler III"));
  assert.ok(isCorrect("tim hardaway jr", "Tim Hardaway Jr."));
});

test("initials", () => {
  assert.equal(initials("Paul George"), "P.G.");
  assert.equal(initials("Karl-Anthony Towns"), "K.T.");
});

test("hintsFor reveals in order, max 4", () => {
  assert.deepEqual(hintsFor(p, 0), []);
  assert.deepEqual(hintsFor(p, 2), ["Year: 2017", "Position: Forward"]);
  const all = hintsFor(p, 9);
  assert.equal(all.length, 4);
  assert.equal(all[2], "4x All-Star at the time of the trade");
  assert.equal(all[3], "Initials: P.G.");
});

test("shareText", () => {
  assert.equal(shareText(12, "medium", [false, false, true]), "TRAED #12 (Medium) 3/6\n🟥🟥🟩");
  assert.equal(shareText(3, "hard", Array(6).fill(false)), "TRAED #3 (Hard) X/6\n🟥🟥🟥🟥🟥🟥");
  assert.ok(!shareText(1, "easy", [true]).includes("George"));
});
