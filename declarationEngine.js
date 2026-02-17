export function declarationDecision(player, context) {
  const stock = player.overall_rating * 0.4 + player.potential * 0.3 + player.media_hype * 0.2 + (context.teamSuccess || 70) * 0.1;
  const stayBias = (player.NIL_value || 0) * 8 + (context.playingTime ? 6 : -6);
  const injuryPenalty = (player.injury_risk || 0.2) * 25;
  const transferBias = context.coachRelationship < 50 ? 25 : 0;

  const enterScore = stock - stayBias - injuryPenalty;
  const transferScore = transferBias + (context.schemeFit < 50 ? 15 : 0);
  const redshirtScore = player.class === "FR" && player.overall_rating < 78 ? 40 : 5;
  const retireScore = context.disciplineIssue ? 20 : 1;

  if (retireScore > 25) return "retire";
  if (transferScore > enterScore && transferScore > redshirtScore) return "transfer";
  if (redshirtScore > enterScore && player.class !== "SR") return "redshirt";
  if (enterScore > 60 || player.class === "SR") return "draft";
  return "stay";
}
