export function buildDraftPool({ collegePlayers, generatedProspects = [], portalPlayers = [], jucoPlayers = [], internationalPlayers = [] }) {
  return [
    ...collegePlayers.map((p) => ({ ...p, source: "college" })),
    ...generatedProspects.map((p) => ({ ...p, source: "generated" })),
    ...portalPlayers.map((p) => ({ ...p, source: "portal" })),
    ...jucoPlayers.map((p) => ({ ...p, source: "juco" })),
    ...internationalPlayers.map((p) => ({ ...p, source: "international" }))
  ];
}

export function rankProspects(pool, board) {
  const grades = new Map(board.map((b) => [b.id, b.scoutGrade]));
  return [...pool].sort((a, b) => (grades.get(b.id) || b.overall_rating || 70) - (grades.get(a.id) || a.overall_rating || 70));
}

export function draftToNfl(league, rankedPool, rounds = 7) {
  const picksPerRound = league.teams.length;
  const drafted = [];
  let idx = 0;
  for (let r = 1; r <= rounds; r += 1) {
    const order = [...league.teams].sort((a, b) => a.stats.wins - b.stats.wins);
    for (let p = 0; p < picksPerRound; p += 1) {
      const team = order[p];
      const prospect = rankedPool[idx++];
      if (!prospect) break;
      drafted.push({ round: r, pick: p + 1, teamId: team.id, prospect });
    }
  }
  return drafted;
}
