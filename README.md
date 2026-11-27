# TRAED

The daily NBA trade puzzle. Every day one real NBA trade breaks with one player hidden. You get six guesses, and each wrong guess unlocks a new update: the year, the position, a career note, then the initials.

## Files

- `index.html`, `css/style.css`, `js/ui.js`: the page
- `js/game.js`: game logic (puzzle of the day, guess checking, hints, share text)
- `js/teams.js`: team abbreviations and colours
- `data/puzzles.json`: the puzzles, in play order (day 1 = 2026-12-01, UTC)
- `data/players.json`: every NBA player name, for autocomplete
- `tests/`: run `npm test` (Node 20+)

## Adding puzzles

Add entries to the end of `data/puzzles.json`. Each one needs `difficulty`, `date`, `answer`, `position`, `note`, `source` and `sides`; put `"???"` where the hidden player goes. Run `npm test` before publishing; it checks every name against the player list and the easy/hard spacing.

Test any day locally with `index.html#day-9` (day numbers start at 0).
