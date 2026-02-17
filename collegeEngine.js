export async function loadCollegeUniverse() {
  const [colleges, players, recruits, portal] = await Promise.all([
    fetch("colleges.json").then(r => r.json()),
    fetch("collegePlayers.json").then(r => r.json()),
    fetch("recruits.json").then(r => r.json()),
    fetch("transferPortal.json").then(r => r.json())
  ]);

  return {
    year: 1,
    week: 1,
    rankings: [],
    playoffs: [],
    bowls: [],
    colleges: colleges.colleges,
    players: players.players,
    recruits: recruits.recruits,
    transferPortal: portal.portalPlayers,
    nilEconomy: { inflation: 1.0, sponsorshipPool: 120 },
    historicalSeasons: []
  };
}

export function simulateCollegeWeek(college) {
  college.players.forEach((p) => {
    const dev = p.development_curve === "Fast" ? 0.8 : p.development_curve === "Slow" ? 0.2 : 0.45;
    if (Math.random() < dev * 0.08) p.overall_rating = Math.min(p.potential, p.overall_rating + 1);
    if (Math.random() < p.injury_risk * 0.03) p.injuredWeeks = (p.injuredWeeks || 0) + 1;
    if (p.injuredWeeks) p.injuredWeeks -= 1;
  });

  college.rankings = [...college.colleges]
    .map((c) => {
      const roster = college.players.filter((p) => p.college === c.name);
      const score = roster.length ? roster.reduce((s, p) => s + p.overall_rating, 0) / roster.length : 65;
      return { college: c.name, score: Math.round(score) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 25);

  college.week += 1;
}

export function buildRivalryMap(colleges) {
  const map = {};
  colleges.forEach((c) => { map[c.name] = c.rivals || []; });
  return map;
}
