export function initHistory() {
  return {
    seasons: [],
    dynasties: [],
    goatRankings: [],
    eraComparisons: [],
    mediaHistory: [],
    scandals: []
  };
}

export function recordSeason(history, payload) {
  history.seasons.push(payload);
  history.seasons = history.seasons.slice(-120);
}

export function updateGoatRankings(history, legacyProfiles) {
  history.goatRankings = [...legacyProfiles]
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, 25);
}
