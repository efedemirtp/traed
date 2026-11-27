// Team abbreviation + primary / secondary colours used for the deal panels.
export const TEAMS = {
  "Atlanta Hawks": ["ATL", "#E03A3E", "#C1D32F"],
  "Boston Celtics": ["BOS", "#007A33", "#BA9653"],
  "Brooklyn Nets": ["BKN", "#000000", "#A1A1A4"],
  "Cleveland Cavaliers": ["CLE", "#860038", "#FDBB30"],
  "Dallas Mavericks": ["DAL", "#00538C", "#B8C4CA"],
  "Denver Nuggets": ["DEN", "#0E2240", "#FEC524"],
  "Detroit Pistons": ["DET", "#C8102E", "#1D42BA"],
  "Golden State Warriors": ["GSW", "#1D428A", "#FFC72C"],
  "Houston Rockets": ["HOU", "#CE1141", "#C4CED4"],
  "Indiana Pacers": ["IND", "#002D62", "#FDBB30"],
  "LA Clippers": ["LAC", "#C8102E", "#1D428A"],
  "Los Angeles Lakers": ["LAL", "#552583", "#FDB927"],
  "Memphis Grizzlies": ["MEM", "#5D76A9", "#12173F"],
  "Miami Heat": ["MIA", "#98002E", "#F9A01B"],
  "Milwaukee Bucks": ["MIL", "#00471B", "#EEE1C6"],
  "Minnesota Timberwolves": ["MIN", "#0C2340", "#78BE20"],
  "New Orleans Hornets": ["NOH", "#00778B", "#FDB927"],
  "New Orleans Pelicans": ["NOP", "#0C2340", "#C8102E"],
  "New York Knicks": ["NYK", "#006BB6", "#F58426"],
  "Oklahoma City Thunder": ["OKC", "#007AC1", "#EF3B24"],
  "Orlando Magic": ["ORL", "#0077C0", "#C4CED4"],
  "Philadelphia 76ers": ["PHI", "#006BB6", "#ED174C"],
  "Phoenix Suns": ["PHX", "#1D1160", "#E56020"],
  "Portland Trail Blazers": ["POR", "#E03A3E", "#000000"],
  "Sacramento Kings": ["SAC", "#5A2D81", "#63727A"],
  "San Antonio Spurs": ["SAS", "#1C1C1C", "#C4CED4"],
  "Seattle SuperSonics": ["SEA", "#00653A", "#FFC200"],
  "Toronto Raptors": ["TOR", "#CE1141", "#000000"],
  "Utah Jazz": ["UTA", "#002B5C", "#F9A01B"],
  "Washington Wizards": ["WAS", "#002B5C", "#E31837"],
};

export function team(name) {
  const t = TEAMS[name];
  return t ? { abbr: t[0], c1: t[1], c2: t[2] } : { abbr: name.slice(0, 3).toUpperCase(), c1: "#333", c2: "#999" };
}

export function inkFor(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? "#0c2257" : "#ffffff";
}
