export function applyFatigueAndMorale(team, event = {}) {
  team.roster.forEach((p) => {
    p.fatigue = Math.min(100, Math.max(0, p.fatigue + (event.gamePlayed ? 12 : -8)));
    if (event.win) p.morale = Math.min(100, p.morale + 3);
    if (event.loss) p.morale = Math.max(0, p.morale - 4);
    if (event.mediaBoost) p.morale = Math.min(100, p.morale + 2);
    if (event.mediaHit) p.morale = Math.max(0, p.morale - 3);

    const fatiguePenalty = Math.floor(p.fatigue / 25);
    p.overall = Math.max(45, Math.min(p.potential, p.overall - fatiguePenalty + (event.rest ? 1 : 0)));
  });
  team.chemistry = computeTeamChemistry(team);
}

export function computeTeamChemistry(team) {
  const avgMorale = team.roster.length ? team.roster.reduce((s, p) => s + p.morale, 0) / team.roster.length : 60;
  const leaderCount = team.roster.filter((p) => (p.personality || []).includes("leader")).length;
  const selfish = team.roster.filter((p) => (p.personality || []).includes("selfish")).length;
  return Math.round(Math.max(30, Math.min(95, avgMorale + leaderCount * 0.8 - selfish * 0.6)));
}

export function processInjuries(team) {
  const injuries = [];
  team.roster.forEach((p) => {
    if (p.injury && p.injury.games > 0) {
      p.injury.games -= 1;
      if (p.injury.games <= 0) p.injury = null;
      return;
    }
    const risk = p.injury_risk + p.fatigue / 400;
    if (Math.random() < risk * 0.05) {
      const sev = randomSeverity();
      p.injury = { severity: sev, games: sev === "Minor" ? 1 : sev === "Moderate" ? 3 : 6 };
      injuries.push({ player: p.name, severity: sev });
    }
  });
  return injuries;
}

function randomSeverity() {
  const r = Math.random();
  if (r < 0.65) return "Minor";
  if (r < 0.9) return "Moderate";
  return "Major";
}
