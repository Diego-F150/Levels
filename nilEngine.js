export function calculateNIL(player, collegeMeta, socialGrowth = 0) {
  const market = collegeMeta?.market_size || 5;
  const prestige = collegeMeta?.prestige || 70;
  const base = (player.recruiting_stars * 0.35) + (player.media_hype * 0.02) + (player.popularity * 0.015);
  const performance = player.overall_rating * 0.01;
  const value = Number((base + performance + market * 0.08 + prestige * 0.005 + socialGrowth * 0.05).toFixed(2));
  return Math.max(0.1, value);
}

export function generateBrandDeals(player) {
  const tiers = ["Local", "Regional", "National", "Mega"];
  const tierIdx = Math.min(3, Math.floor(player.NIL_value / 1.5));
  return {
    tier: tiers[tierIdx],
    sponsor: ["GridFuel", "PrimePlay", "MetroBank", "EliteAuto"][tierIdx],
    annual: Number((player.NIL_value * (tierIdx + 1)).toFixed(2))
  };
}
