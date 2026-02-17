import { hofScore, hofTier } from "./hofEngine.js";

const GROUPS = [
  { name: "Media", weight: 0.28, bias: 1.05 },
  { name: "Former players", weight: 0.2, bias: 1.0 },
  { name: "Coaches", weight: 0.18, bias: 0.98 },
  { name: "Fans", weight: 0.14, bias: 0.95 },
  { name: "Analysts", weight: 0.12, bias: 1.08 },
  { name: "Legends committee", weight: 0.08, bias: 1.1 }
];

export function runHofVote(candidates, classLimit = 8) {
  const ballots = candidates.map((c) => {
    const score = hofScore(c.profile);
    const pct = GROUPS.reduce((sum, g) => sum + Math.min(100, Math.max(0, score * g.bias * 0.6)) * g.weight, 0);
    return {
      playerId: c.playerId,
      name: c.profile.name,
      score,
      votePct: Number(pct.toFixed(1)),
      tier: hofTier(score),
      controversy: pct > 68 && pct < 75
    };
  }).sort((a, b) => b.votePct - a.votePct);

  const inducted = ballots.filter((b) => b.votePct >= 75).slice(0, classLimit);
  const snubs = ballots.filter((b) => b.votePct >= 65 && b.votePct < 75);
  return { ballots, inducted, snubs };
}
