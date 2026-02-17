export function buildLegacyProfile(player, career = {}) {
  const profile = {
    playerId: player.id,
    name: player.name,
    teamsPlayedFor: career.teams || [player.team],
    championships: career.championships || 0,
    awards: career.awards || [],
    records: career.records || [],
    iconicMoments: career.iconicMoments || [],
    rivalries: career.rivalries || [],
    fanReputation: career.fanReputation || 70,
    mediaReputation: career.mediaReputation || 68,
    dynastyImpact: career.dynastyImpact || 0,
    eraInfluence: career.eraInfluence || 0,
    careerStats: career.stats || {}
  };
  return profile;
}

export function legacyScore(profile) {
  return Math.round(
    (profile.championships * 12) +
    (profile.awards.length * 7) +
    (profile.records.length * 6) +
    ((profile.fanReputation + profile.mediaReputation) * 0.6) +
    (profile.dynastyImpact * 2) +
    (profile.eraInfluence * 2)
  );
}
