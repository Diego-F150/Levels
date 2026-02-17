import { legacyScore } from "./legacyEngine.js";

export function hofScore(profile) {
  const stats = profile.careerStats || {};
  const careerStatsScore = (stats.yards || 0) / 2000 + (stats.tds || 0) * 1.2;
  const championships = profile.championships * 10;
  const awards = (profile.awards || []).length * 6;
  const records = (profile.records || []).length * 5;
  const longevity = (stats.seasons || 0) * 2;
  const fame = (profile.fanReputation + profile.mediaReputation) * 0.35;
  const eraImpact = profile.eraInfluence * 2;
  const iconic = (profile.iconicMoments || []).length * 4;
  return Math.round(careerStatsScore + championships + awards + records + longevity + fame + eraImpact + iconic + legacyScore(profile) * 0.2);
}

export function hofTier(score) {
  if (score >= 180) return "First-ballot";
  if (score >= 145) return "Lock";
  if (score >= 115) return "Likely";
  return "Borderline";
}

export function eligibleForHof(playerRetiredYears, seasonsPlayed) {
  return playerRetiredYears >= 5 && seasonsPlayed >= 5;
}
