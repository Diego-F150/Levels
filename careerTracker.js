export function ensureCareerRecord(store, player) {
  if (!store[player.id]) {
    store[player.id] = {
      playerId: player.id,
      name: player.name,
      seasons: 0,
      yards: 0,
      tds: 0,
      awards: [],
      championships: 0,
      teams: [player.team],
      records: [],
      iconicMoments: []
    };
  }
  return store[player.id];
}

export function addSeasonStats(store, player, stats) {
  const rec = ensureCareerRecord(store, player);
  rec.seasons += 1;
  rec.yards += stats.yards || 0;
  rec.tds += stats.tds || 0;
  if (stats.award) rec.awards.push(stats.award);
  if (stats.championship) rec.championships += 1;
  if (stats.iconicMoment) rec.iconicMoments.push(stats.iconicMoment);
}
