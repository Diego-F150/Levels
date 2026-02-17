export function retirementProbability(player, context) {
  const ageScore = Math.max(0, player.age - 28) * 4;
  const injuryScore = (context.injuryHistory || 0) * 8;
  const earningsScore = Math.min(20, (context.careerEarnings || 0) / 20);
  const ringScore = (context.championships || 0) * 4;
  const moraleScore = player.morale < 45 ? 12 : 0;
  const roleScore = context.role === "backup" ? 8 : 0;

  const traitMap = {
    loyal: -3,
    competitor: -6,
    ring_chaser: -2,
    family_first: 6,
    greedy: -4,
    fame_driven: -1
  };
  const traitAdjust = (context.personalityTraits || []).reduce((s, t) => s + (traitMap[t] || 0), 0);
  return Math.max(0, Math.min(95, Math.round(5 + ageScore + injuryScore + earningsScore + ringScore + moraleScore + roleScore + traitAdjust)));
}

export function shouldRetire(player, context) {
  const prob = retirementProbability(player, context);
  return Math.random() * 100 < prob;
}

export function retirementNarrative(player) {
  const events = ["farewell season", "press conference", "retirement tour", "tribute game", "jersey retirement buzz", "comeback rumor"]; 
  return `${player.name} announces retirement amid ${events[Math.floor(Math.random() * events.length)]}.`;
}
