export const LAUNCH_DATE = "2026-12-01";
export const MAX_GUESSES = 6;

const DAY = 86400000;

export function puzzleIndex(now = new Date()) {
  const start = Date.parse(LAUNCH_DATE + "T00:00:00Z");
  return Math.max(0, Math.floor((now.getTime() - start) / DAY));
}

export function normalize(name) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ (jr|sr|ii|iii|iv)$/, "");
}

export function isCorrect(guess, answer) {
  return normalize(guess) === normalize(answer);
}

export function initials(name) {
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0][0];
  const last = parts[parts.length - 1][0];
  return `${first}.${last}.`.toUpperCase();
}

export function hintsFor(puzzle, wrongCount) {
  const all = [
    `Year: ${puzzle.date.slice(0, 4)}`,
    `Position: ${puzzle.position}`,
    puzzle.note,
    `Initials: ${initials(puzzle.answer)}`,
  ];
  return all.slice(0, Math.min(wrongCount, all.length));
}

const LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" };

export function shareText(number, difficulty, results) {
  const won = results[results.length - 1] === true;
  const score = won ? results.length : "X";
  const squares = results.map((r) => (r ? "🟩" : "🟥")).join("");
  return `TRAED #${number} (${LABEL[difficulty]}) ${score}/${MAX_GUESSES}\n${squares}`;
}
