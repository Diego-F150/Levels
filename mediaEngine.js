import { makeReactionPosts } from "./reactionEngine.js";
import { createPost, attachComments, updateTrends, viralityScore } from "./socialEngine.js";
import { generateNarrativeEvent, storyImpact } from "./narrativeEngine.js";

export function processMediaEvent(game, event) {
  const team = game.league.teams.find((t) => t.id === game.league.userTeamId);
  const reactions = makeReactionPosts(event, { teamName: `${team.city} ${team.name}` });

  reactions.forEach((r) => {
    const author = r.type === "media"
      ? game.social.accounts.journalists[Math.floor(Math.random() * game.social.accounts.journalists.length)]
      : game.social.accounts.fans[Math.floor(Math.random() * game.social.accounts.fans.length)];

    const post = createPost(game.social, {
      app: author.app || "Blitzr",
      author: author.handle,
      teamId: team.id,
      text: r.text,
      hashtags: r.hashtags.slice(0, 2)
    });
    attachComments(post, game.social.accounts.fans.sort(() => 0.5 - Math.random()), team.name);
    const viral = viralityScore(post);

    if (viral > 1400) {
      post.thread.push({ text: "Thread: This post is exploding league-wide." });
      team.attendance = Math.min(100, (team.attendance || 70) + 2);
      team.teamValue = Math.round((team.teamValue || 5000) * 1.002);
    }
  });

  const story = generateNarrativeEvent(game.league, team);
  if (story) {
    const impacts = storyImpact(story);
    game.logs.unshift(`[Narrative] ${story.title}: ${story.details}`);
    team.chemistry = Math.max(20, Math.min(99, (team.chemistry || 60) + impacts.chemistryDelta));
    team.roster.forEach((p) => { p.morale = Math.max(0, Math.min(100, p.morale + impacts.moraleDelta)); });
    game.coach.pressure = Math.max(0, Math.min(100, game.coach.pressure + impacts.pressureDelta));
    if (story.type === "scandal") game.history.scandals.push({ year: game.league.year, week: game.league.week, details: story.details });
  }

  updateTrends(game.social);
}
