export async function loadScoutingReports() {
  const data = await fetch("scoutingReports.json").then((r) => r.json());
  return data.reports;
}

export function buildScoutingBoard(prospects, reports) {
  return prospects.map((p) => {
    const rep = reports.find((r) => r.playerId === p.id) || defaultReport(p.id);
    const grade = Math.round(rep.film_grade * 0.5 + p.overall_rating * 0.2 + p.potential * 0.3 + rep.pro_day_boost);
    const risk = Math.round((rep.bust_probability * 100) + (rep.injury_flag ? 10 : 0) + (rep.character_flag ? 8 : 0));
    return {
      ...p,
      scoutGrade: grade,
      bustProbability: rep.bust_probability,
      characterFlag: rep.character_flag,
      injuryFlag: rep.injury_flag,
      sleeper: rep.sleeper,
      schemeFits: rep.scheme_fits,
      combine: rep.combine,
      draftTier: grade >= 92 ? "Blue Chip" : grade >= 84 ? "Day 1" : grade >= 76 ? "Day 2" : "Day 3",
      riskScore: risk
    };
  }).sort((a, b) => b.scoutGrade - a.scoutGrade);
}

export function generateMockDraft(board, teamCount = 32) {
  return board.slice(0, teamCount).map((p, i) => ({ pick: i + 1, name: p.name, position: p.position, school: p.college, sleeper: p.sleeper }));
}

function defaultReport(playerId) {
  return {
    playerId,
    film_grade: 75,
    combine: { forty: 4.8, bench: 15, vertical: 30 },
    pro_day_boost: 0,
    scheme_fits: ["Balanced"],
    bust_probability: 0.25,
    character_flag: false,
    injury_flag: false,
    sleeper: false
  };
}
