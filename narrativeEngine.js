export function generateNarrativeEvent(league, team) {
  const streak = team.stats.wins - team.stats.losses;
  if (streak >= 3) {
    return { type: "hype", title: "Winning Streak", details: `${team.city} ${team.name} are red-hot and drawing national hype.` };
  }
  if (streak <= -3) {
    return { type: "panic", title: "Losing Spiral", details: `${team.city} ${team.name} fanbase is demanding changes.` };
  }
  if (Math.random() < 0.06) {
    return { type: "scandal", title: "Locker Room Buzz", details: `${team.city} ${team.name} star reportedly unhappy with role.` };
  }
  return null;
}

export function storyImpact(event) {
  if (!event) return { moraleDelta: 0, chemistryDelta: 0, pressureDelta: 0 };
  if (event.type === "hype") return { moraleDelta: 3, chemistryDelta: 2, pressureDelta: -2 };
  if (event.type === "panic") return { moraleDelta: -4, chemistryDelta: -3, pressureDelta: 4 };
  if (event.type === "scandal") return { moraleDelta: -5, chemistryDelta: -5, pressureDelta: 6 };
  return { moraleDelta: 0, chemistryDelta: 0, pressureDelta: 0 };
}
