export function processTransferPortal(college) {
  const moved = [];
  college.players.forEach((p) => {
    if (Math.random() < 0.04 && p.class !== "SR") {
      college.transferPortal.push({ id: `tp-${p.id}`, name: p.name, from: p.college, position: p.position, overall: p.overall_rating, eligibility: "2 years", asking_NIL: Number((p.NIL_value * 0.7).toFixed(1)), reason: "playing_time" });
      moved.push(p.name);
    }
  });
  return moved;
}

export function signPortalPlayer(college, portalId, targetCollege) {
  const idx = college.transferPortal.findIndex((p) => p.id === portalId);
  if (idx < 0) return null;
  const p = college.transferPortal.splice(idx, 1)[0];
  const newP = {
    id: Date.now(),
    name: p.name,
    college: targetCollege,
    conference: college.colleges.find(c => c.name === targetCollege)?.conference || "Independent",
    position: p.position,
    class: "JR",
    age: 21,
    height: "6-1",
    weight: 210,
    hometown: "Transfer",
    recruiting_stars: 3,
    overall_rating: p.overall,
    potential: p.overall + 8,
    development_curve: "Normal",
    NIL_value: p.asking_NIL,
    media_hype: 70,
    personality_traits: ["competitor"],
    injury_risk: 0.2,
    discipline_rating: 80,
    popularity: 65
  };
  college.players.push(newP);
  return newP;
}
