import { puzzleIndex, normalize, isCorrect, hintsFor, shareText, MAX_GUESSES } from "./game.js";
import { team, inkFor } from "./teams.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const KEY = "traed:v1";
const UPDATE_LABELS = ["Year of the deal", "Position", "Career note", "Initials"];
const LOCKED_TEXT = ["Unlocks after a wrong guess", "Unlocks after 2 wrong guesses", "Unlocks after 3 wrong guesses", "Unlocks after 4 wrong guesses"];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { days: {}, seenHelp: false }; }
  catch { return { days: {}, seenHelp: false }; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: play without saving */ }
}

const store = load();
const params = new URLSearchParams(location.search);
const hashDay = /^#day-(\d+)$/.exec(location.hash);
const dayIdx = params.has("day") ? Math.max(0, parseInt(params.get("day"), 10) || 0)
  : hashDay ? +hashDay[1] : puzzleIndex();

const [puzzles, players] = await Promise.all([
  fetch("data/puzzles.json").then((r) => r.json()),
  fetch("data/players.json").then((r) => r.json()),
]);
const puzzle = puzzles[dayIdx % puzzles.length];
const number = dayIdx + 1;
const playerIndex = players.map((name) => ({ name, n: normalize(name) }));
const playerSet = new Set(playerIndex.map((p) => p.n));
const answerSide = puzzle.sides.find((s) => s.receives.some((x) => x.startsWith("???")));

const state = store.days[dayIdx] || (store.days[dayIdx] = { guesses: [], done: false, won: false });
const wrongCount = () => state.guesses.filter((g) => !isCorrect(g, puzzle.answer)).length;

/* ---------- deal board ---------- */
const SIL = `<svg class="sil" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="13" r="8"/><path d="M4 40c0-9 7-15 16-15s16 6 16 15z"/></svg>`;

function slotHTML() {
  const tag = puzzle.sides.flatMap((s) => s.receives).find((x) => x.startsWith("???")).slice(3).trim();
  if (state.done) {
    return `<li class="slot ${state.won ? "solved" : "missed"}">${SIL}<span class="redact-name">${esc(puzzle.answer)}</span>
      <span class="stamp">${state.won ? "Confirmed" : "Fleeced"}</span></li>`;
  }
  return `<li class="slot">${SIL}<span class="redact" aria-label="Hidden player"></span><span class="slot-note">${tag ? "draft rights" : "unconfirmed"}</span></li>`;
}

function renderTrade() {
  $("trade").innerHTML = puzzle.sides.map((side, i) => {
    const t = team(side.team);
    const items = side.receives.map((x) => {
      if (x.startsWith("???")) return slotHTML();
      if (x.startsWith("+ ")) return `<li class="pick">${esc(x.slice(2))}</li>`;
      const tagged = x.endsWith("(draft rights)");
      return `<li class="${tagged ? "tag" : ""}">${esc(x.replace(/\s*\(draft rights\)$/, ""))}</li>`;
    }).join("");
    const panel = `<article class="panel" style="--team:${t.c1};--team-2:${t.c2};--team-ink:${inkFor(t.c1)}">
      <div class="panel-abbr">${t.abbr}</div>
      <div class="panel-body"><div class="panel-team">${esc(side.team)}<span>receive</span></div><ul class="roster">${items}</ul></div>
    </article>`;
    return (i ? `<div class="swap" aria-hidden="true">⇄</div>` : "") + panel;
  }).join("");
}

function renderTicker() {
  const left = MAX_GUESSES - state.guesses.length;
  const abbrs = puzzle.sides.map((s) => team(s.team).abbr).join(" ⇄ ");
  const items = state.done
    ? [state.won ? `Confirmed: ${puzzle.answer} is on the move` : `The deal is done, and ${puzzle.answer} was the name`, `${abbrs} trade complete`, "Next trade breaks at 00:00 UTC"]
    : [`${abbrs}: one name still unconfirmed`, `${left} guess${left === 1 ? "" : "es"} left on the clock`, "Every wrong guess brings a new update", `TRAED #${number}`];
  const line = items.map((s) => `<b>●</b>${esc(s)}`).join("");
  $("ticker").innerHTML = line + line;
}

/* ---------- desk, feed, ruled-out ---------- */
function render({ fresh = false } = {}) {
  $("puzzleNo").textContent = `#${number}`;
  $("badge").textContent = puzzle.difficulty;
  $("badge").className = `diff ${puzzle.difficulty}`;

  const wrong = wrongCount();
  $("pips").innerHTML = Array.from({ length: MAX_GUESSES }, (_, i) => `<i class="${i < state.guesses.length ? "used" : ""}"></i>`).join("");

  const unlocked = hintsFor(puzzle, state.done ? 4 : wrong);
  $("hints").innerHTML = UPDATE_LABELS.map((label, i) => {
    if (i < unlocked.length) {
      const val = unlocked[i].replace(/^(Year|Position|Initials): /, "");
      const isNew = fresh && i === unlocked.length - 1 && !state.done;
      return `<li class="${isNew ? "fresh" : ""}"><span class="upd">Update ${i + 1}</span><div><div class="what">${label}</div><div class="val">${esc(val)}</div></div></li>`;
    }
    return `<li class="locked"><span class="upd">Update ${i + 1}</span><div class="val">${LOCKED_TEXT[i]}</div></li>`;
  }).join("");

  const misses = state.guesses.filter((g) => !isCorrect(g, puzzle.answer));
  $("history").innerHTML = misses.length || state.won
    ? state.guesses.map((g, i) => {
        const ok = isCorrect(g, puzzle.answer);
        const isNew = fresh && i === state.guesses.length - 1 && !ok;
        return `<li class="${ok ? "yes" : ""} ${isNew ? "fresh" : ""}">${esc(g)}</li>`;
      }).join("")
    : `<li class="empty">Nobody yet. Your wrong guesses will be listed here.</li>`;

  if (state.done) {
    $("guessArea").classList.add("hidden");
    $("resultBtn").classList.remove("hidden");
    $("alertText").textContent = state.won ? "Deal confirmed" : "Deal is done";
  } else {
    const left = MAX_GUESSES - state.guesses.length;
    $("msg").textContent = state.guesses.length ? `${left} guess${left === 1 ? "" : "es"} left.` : "Six guesses. The board updates after each miss.";
  }
  renderTicker();
}

/* ---------- guessing ---------- */
let active = 0;
let current = [];

function suggestions(q) {
  const n = normalize(q);
  if (n.length < 2) return [];
  const guessed = new Set(state.guesses.map(normalize));
  const starts = [], wordStarts = [], contains = [];
  for (const p of playerIndex) {
    if (guessed.has(p.n)) continue;
    if (p.n.startsWith(n)) starts.push(p.name);
    else if (p.n.split(" ").some((w) => w.startsWith(n))) wordStarts.push(p.name);
    else if (p.n.includes(n)) contains.push(p.name);
  }
  return [...starts, ...wordStarts, ...contains].slice(0, 8);
}

function drawSuggest() {
  $("suggest").innerHTML = current
    .map((name, i) => `<li role="option" data-i="${i}" class="${i === active ? "active" : ""}">${esc(name)}</li>`)
    .join("");
}

function shake() {
  const input = $("guess");
  input.classList.remove("shake");
  void input.offsetWidth;
  input.classList.add("shake");
}
function reject(text) { $("msg").textContent = text; shake(); }

function submit(name) {
  if (state.done || !name) return;
  const n = normalize(name);
  if (!playerSet.has(n)) return reject("That name isn't in our player list. Pick one from the suggestions.");
  if (state.guesses.some((g) => normalize(g) === n)) return reject("You already guessed him.");
  state.guesses.push(name);
  const won = isCorrect(name, puzzle.answer);
  if (won) { state.done = true; state.won = true; }
  else if (state.guesses.length >= MAX_GUESSES) state.done = true;
  save();
  $("guess").value = "";
  current = [];
  drawSuggest();
  render({ fresh: true });
  if (!won && !state.done) shake();
  if (state.done) {
    renderTrade();
    if (won) confetti();
    setTimeout(showEnd, won ? 1400 : 900);
  }
}

$("guess").addEventListener("input", (e) => { current = suggestions(e.target.value); active = 0; drawSuggest(); });
$("guess").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { active = Math.min(active + 1, current.length - 1); drawSuggest(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { active = Math.max(active - 1, 0); drawSuggest(); e.preventDefault(); }
  else if (e.key === "Enter") submit(current[active] ?? e.target.value);
  else if (e.key === "Escape") { current = []; drawSuggest(); }
});
$("suggest").addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) submit(current[+li.dataset.i]); });

/* ---------- confetti in the winning team's colours ---------- */
function confetti() {
  if (reduceMotion) return;
  const cv = $("confetti"), ctx = cv.getContext("2d");
  const dpr = devicePixelRatio || 1;
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.scale(dpr, dpr);
  const t = team(answerSide.team);
  const colors = [t.c1, t.c2, "#ffd21a", "#ffffff"];
  const bits = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 80, y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
    w: 6 + Math.random() * 6, h: 10 + Math.random() * 8, c: colors[(Math.random() * colors.length) | 0],
  }));
  const start = performance.now();
  (function frame(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bits) {
      b.vy += 0.35; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
    }
    if (now - start < 3200) requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })(start);
}

/* ---------- stats & end screen ---------- */
function stats() {
  const done = Object.entries(store.days).filter(([, d]) => d.done).map(([k, d]) => [+k, d.won]).sort((a, b) => a[0] - b[0]);
  const wins = done.filter(([, w]) => w).length;
  let max = 0, run = 0, prev = null;
  for (const [day, won] of done) {
    run = !won ? 0 : prev !== null && day === prev + 1 && run > 0 ? run + 1 : 1;
    max = Math.max(max, run);
    prev = day;
  }
  const last = done[done.length - 1];
  const cur = last && (last[0] === dayIdx || last[0] === dayIdx - 1) ? run : 0;
  return { played: done.length, pct: done.length ? Math.round((wins / done.length) * 100) : 0, cur, max };
}

function statsHTML() {
  const s = stats();
  return [["Played", s.played], ["Win %", s.pct], ["Streak", s.cur], ["Best streak", s.max]]
    .map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join("");
}

const results = () => state.guesses.map((g) => isCorrect(g, puzzle.answer));

function showEnd() {
  const t = team(answerSide.team);
  const n = state.guesses.length;
  $("endTag").textContent = state.won ? "Official" : "Fleeced";
  $("endTag").className = "lower-tag" + (state.won ? "" : " missed");
  $("endKicker").textContent = state.won
    ? (n === 1 ? "First guess. You had this before the press release." : n <= 3 ? `Got him in ${n}. Front office material.` : `Got him in ${n}. Sources confirm.`)
    : "Six guesses, no confirmation. The missing player was";
  $("endAnswer").textContent = puzzle.answer;
  $("endSub").innerHTML = `to the <b style="background:${t.c1};color:${inkFor(t.c1)}">${esc(answerSide.team)}</b> · ${puzzle.date.slice(0, 4)}`;
  $("endGrid").innerHTML = Array.from({ length: MAX_GUESSES }, (_, i) => {
    const r = results()[i];
    return `<i class="${r === undefined ? "" : r ? "yes" : "no"}"></i>`;
  }).join("");
  $("endSource").href = puzzle.source;
  $("statsRow").innerHTML = statsHTML();
  $("shareBtn").textContent = "Share result";
  $("endDlg").showModal();
}

$("shareBtn").addEventListener("click", async () => {
  const text = shareText(number, puzzle.difficulty, results()) + "\n" + location.origin + location.pathname;
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    await navigator.clipboard.writeText(text);
    $("shareBtn").textContent = "Copied. Paste it anywhere";
  } catch {
    $("shareBtn").textContent = "Couldn't copy. Select the result by hand";
  }
});

function tick() {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const s = Math.max(0, Math.floor((next - now) / 1000));
  const pad = (x) => String(x).padStart(2, "0");
  $("countdown").textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}
setInterval(tick, 1000);
tick();

document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
$("helpBtn").addEventListener("click", () => $("helpDlg").showModal());
$("statsBtn").addEventListener("click", () => { $("statsRow2").innerHTML = statsHTML(); $("statsDlg").showModal(); });
$("resultBtn").addEventListener("click", showEnd);

renderTrade();
render();
if (!store.seenHelp) { store.seenHelp = true; save(); setTimeout(() => $("helpDlg").showModal(), 900); }
