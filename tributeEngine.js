export function generateTributeEvents(inductionClass) {
  return inductionClass.map((m) => ({
    name: m.name,
    ceremony: "Induction speech",
    statue: Math.random() < 0.35,
    jerseyRetirement: Math.random() < 0.5,
    legendsGameInvite: true
  }));
}

export function scheduleLegacyWeek(teamName, year) {
  return {
    teamName,
    year,
    type: "Legacy Week",
    events: ["Anniversary game", "Ring of honor", "Tribute video", "Legends appearance"]
  };
}
