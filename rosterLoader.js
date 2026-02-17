import { assignPlayerIdentity } from "./aiPersona.js";

const POSITION_ORDER = ["QB", "RB", "WR", "TE", "OL", "DL", "LB", "CB", "S"];

export async function loadPlayers() {
  const res = await fetch("players.json");
  const data = await res.json();
  return data.players;
}

export function autoAssignRosters(leagueTeams, players) {
  const byTeam = players.reduce((acc, p) => {
    if (!acc[p.team]) acc[p.team] = [];
    acc[p.team].push(assignPlayerIdentity(normalizePlayer(p)));
    return acc;
  }, {});

  leagueTeams.forEach((team) => {
    const fullName = `${team.city} ${team.name}`;
    const roster = byTeam[fullName] || [];
    team.roster = roster;
    team.depthChart = buildDepthChart(roster);
    team.chemistry = calculateChemistry(roster);
    team.capUsed = roster.reduce((s, p) => s + p.contract.salary, 0);
  });
}

export function buildDepthChart(roster) {
  const depth = {};
  POSITION_ORDER.forEach((pos) => {
    const group = roster.filter((p) => p.position === pos).sort((a, b) => b.overall - a.overall);
    depth[pos] = {
      starter: group[0] || null,
      backup: group[1] || null,
      reserves: group.slice(2)
    };
  });
  return depth;
}

export function calculateChemistry(roster) {
  if (!roster.length) return 50;
  const loyalty = roster.reduce((s, p) => s + (p.loyaltyScore || 50), 0) / roster.length;
  const controversial = roster.filter((p) => (p.personality || []).includes("controversial")).length;
  return Math.max(35, Math.min(95, Math.round(loyalty - controversial * 1.2 + 10)));
}

export function normalizePlayer(p) {
  return {
    id: p.id,
    name: p.name,
    team: p.team,
    position: p.position,
    jersey_number: p.jersey_number,
    age: p.age,
    height: p.height,
    weight: p.weight,
    college: p.college,
    overall: p.overall_rating,
    speed: p.speed,
    strength: p.strength,
    agility: p.agility,
    awareness: p.awareness,
    potential: p.potential,
    injury_risk: p.injury_risk,
    morale: 70,
    fatigue: 0,
    popularity: Math.round(50 + p.overall_rating / 2),
    fanRating: Math.round(45 + p.overall_rating / 2.2),
    contract: { ...p.contract }
  };
}
