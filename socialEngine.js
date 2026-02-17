import { personaComment } from "./aiPersona.js";

export function createSocialState(mediaPersonas, fanPersonas, teams) {
  return {
    apps: ["Blitzr", "SnapGram", "FaceSpace"],
    posts: [],
    trends: [],
    hashtags: ["#MVP", "#GOAT", "#TradeSzn", "#DraftNight", "#FireTheCoach", "#DynastyWatch"],
    fanPages: teams.map((t) => ({ id: `page-${t.id}`, teamId: t.id, name: `${t.city} ${t.name} Fan Hub` })),
    accounts: {
      journalists: mediaPersonas,
      fans: fanPersonas,
      teams: teams.map((t) => ({ id: `team-${t.id}`, type: "team", handle: `@${t.name.replace(/\s/g, "")}`, teamId: t.id })),
      players: []
    }
  };
}

export function registerPlayerAccounts(social, teams) {
  social.accounts.players = teams.flatMap((t) => t.roster.map((p) => ({
    id: `player-${p.id}`,
    playerId: p.id,
    teamId: t.id,
    type: "player",
    handle: `@${p.name.replace(/\s/g, "")}`
  })));
}

export function createPost(social, input) {
  const post = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    app: input.app,
    author: input.author,
    teamId: input.teamId || null,
    playerId: input.playerId || null,
    text: input.text,
    hashtags: input.hashtags || [],
    likes: Math.floor(Math.random() * 2000),
    reposts: Math.floor(Math.random() * 500),
    ratio: 0,
    emojis: ["🔥", "😬", "💀", "🏈", "👀"].slice(0, Math.floor(Math.random() * 4) + 1),
    poll: input.poll || null,
    comments: [],
    thread: []
  };
  social.posts.unshift(post);
  social.posts = social.posts.slice(0, 400);
  return post;
}

export function attachComments(post, personas, context = "NFL") {
  const sample = personas.slice(0, 8);
  post.comments = sample.map((p) => ({
    author: p.handle,
    text: personaComment(p, context),
    likes: Math.floor(Math.random() * 120)
  }));
  post.ratio = Math.max(0, Math.floor((post.comments.length * 100) / Math.max(1, post.likes)));
}

export function updateTrends(social) {
  const tagCount = {};
  social.posts.slice(0, 80).forEach((p) => p.hashtags.forEach((h) => { tagCount[h] = (tagCount[h] || 0) + 1; }));
  social.trends = Object.entries(tagCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag, score]) => ({ tag, score }));
}

export function viralityScore(post) {
  return Math.round(post.likes * 0.4 + post.reposts * 0.8 + post.comments.length * 4 - post.ratio * 2);
}
