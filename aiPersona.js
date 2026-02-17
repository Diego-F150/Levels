export const PLAYER_TRAITS = ["leader", "selfish", "loyal", "media-friendly", "controversial"];

export function assignPlayerIdentity(player) {
  const weights = {
    leader: Math.random(),
    selfish: Math.random(),
    loyal: Math.random(),
    "media-friendly": Math.random(),
    controversial: Math.random()
  };

  const personality = Object.entries(weights)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([k]) => k);

  player.personality = personality;
  player.loyaltyScore = Math.round(40 + weights.loyal * 40 - weights.selfish * 20);
  return player;
}

export function generateMediaPersonas() {
  const names = ["GridironGuru", "FilmRoomFrank", "HotTakeHolly", "StatNerdSam", "CoachWhisperer", "InsiderIan"];
  return names.map((n, i) => ({
    id: `media-${i + 1}`,
    app: i % 3 === 0 ? "Blitzr" : i % 3 === 1 ? "SnapGram" : "FaceSpace",
    handle: `@${n}`,
    type: i % 2 === 0 ? "journalist" : "influencer",
    tone: ["analytical", "toxic", "balanced", "hype"][i % 4]
  }));
}

export function generateFanPersonas(teams) {
  const archetypes = ["toxic", "loyal", "bandwagon", "analyst", "troll"];
  const fans = [];
  teams.forEach((team, idx) => {
    for (let i = 0; i < 6; i += 1) {
      fans.push({
        id: `fan-${idx}-${i}`,
        teamId: team.id,
        app: i % 3 === 0 ? "Blitzr" : i % 3 === 1 ? "SnapGram" : "FaceSpace",
        handle: `@${team.name.replace(/\s/g, "")}_fan${i}`,
        archetype: archetypes[(idx + i) % archetypes.length]
      });
    }
  });
  return fans;
}

export function personaComment(persona, context) {
  const map = {
    toxic: ["Fraud coach.", "Fire everyone.", "This team is cooked."],
    loyal: ["Ride together.", "Still believe!", "We bounce back."],
    bandwagon: ["I told you they were elite.", "Jumping ship.", "This is my team now."],
    analyst: ["EPA/play was decisive.", "Depth chart mismatch.", "Cap strategy matters."],
    troll: ["L + ratio", "Microwave take incoming", "Trade everyone for picks"]
  };
  const pool = map[persona.archetype || "analyst"] || map.analyst;
  return `${pool[Math.floor(Math.random() * pool.length)]} #${context}`;
}
