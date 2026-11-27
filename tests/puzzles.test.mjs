import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalize } from "../js/game.js";

const puzzles = JSON.parse(readFileSync(new URL("../data/puzzles.json", import.meta.url)));
const players = new Set(JSON.parse(readFileSync(new URL("../data/players.json", import.meta.url))).map(normalize));
const stripTag = (s) => s.replace(/\s*\(draft rights\)$/, "");

test("30 puzzles, 6 easy / 18 medium / 6 hard", () => {
  assert.equal(puzzles.length, 30);
  const c = { easy: 0, medium: 0, hard: 0 };
  puzzles.forEach((p) => c[p.difficulty]++);
  assert.deepEqual(c, { easy: 6, medium: 18, hard: 6 });
});

test("no consecutive easy/easy or hard/hard (including wrap-around)", () => {
  for (let i = 0; i < puzzles.length; i++) {
    const a = puzzles[i].difficulty, b = puzzles[(i + 1) % puzzles.length].difficulty;
    if (a !== "medium") assert.notEqual(a, b, `days ${i} and ${i + 1}`);
  }
});

test("each puzzle well-formed", () => {
  const answers = new Set();
  puzzles.forEach((p, i) => {
    const items = p.sides.flatMap((s) => s.receives);
    assert.equal(items.filter((x) => x.startsWith("???")).length, 1, `puzzle ${i} hidden slots`);
    assert.ok(players.has(normalize(p.answer)), `puzzle ${i} answer not in players: ${p.answer}`);
    for (const x of items) {
      if (x.startsWith("???") || x.startsWith("+ ") || x.endsWith("(draft rights)")) continue;
      assert.ok(players.has(normalize(stripTag(x))), `puzzle ${i} unknown player: ${x}`);
    }
    assert.ok(!items.some((x) => normalize(stripTag(x)) === normalize(p.answer)), `puzzle ${i} answer visible`);
    assert.match(p.source, /^https:\/\//);
    assert.ok(!Number.isNaN(Date.parse(p.date)), `puzzle ${i} date`);
    assert.ok(["Guard", "Forward", "Center"].includes(p.position));
    assert.ok(p.note && p.note.length < 70);
    assert.ok(!answers.has(p.answer), `duplicate answer ${p.answer}`);
    answers.add(p.answer);
  });
});

test("every team in the puzzles has colours", async () => {
  const { TEAMS } = await import("../js/teams.js");
  for (const p of puzzles) for (const s of p.sides) assert.ok(TEAMS[s.team], `missing team ${s.team}`);
});
