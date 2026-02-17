import { loadPlayers, autoAssignRosters, buildDepthChart } from "./rosterLoader.js";
import { generateMediaPersonas, generateFanPersonas } from "./aiPersona.js";
import { createSocialState, registerPlayerAccounts } from "./socialEngine.js";
import { processMediaEvent } from "./mediaEngine.js";
import { createCoachProfile, applyCoachOutcome } from "./reputationSystem.js";
import { applyFatigueAndMorale, processInjuries, computeTeamChemistry } from "./moraleSystem.js";
import { loadCollegeUniverse, simulateCollegeWeek, buildRivalryMap } from "./collegeEngine.js";
import { loadScoutingReports, buildScoutingBoard, generateMockDraft } from "./scoutingEngine.js";
import { buildDraftPool, rankProspects } from "./draftPipeline.js";
import { declarationDecision } from "./declarationEngine.js";
import { processTransferPortal } from "./transferEngine.js";
import { calculateNIL, generateBrandDeals } from "./nilEngine.js";
import { shouldRetire, retirementProbability, retirementNarrative } from "./retirementEngine.js";
import { buildLegacyProfile, legacyScore } from "./legacyEngine.js";
import { eligibleForHof } from "./hofEngine.js";
import { runHofVote } from "./hofVotingEngine.js";
import { ensureCareerRecord, addSeasonStats } from "./careerTracker.js";
import { initHistory, recordSeason, updateGoatRankings } from "./historyEngine.js";
import { generateTributeEvents, scheduleLegacyWeek } from "./tributeEngine.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const menuPanel = document.getElementById("menuPanel");
const hudPanel = document.getElementById("hudPanel");
const managePanel = document.getElementById("managePanel");
const logPanel = document.getElementById("logPanel");
const soundToggle = document.getElementById("soundToggle");
const resetSave = document.getElementById("resetSave");

const STORAGE_KEY = "rfm_college_legacy_v1";
const FIELD = { left: 40, right: 920, top: 40, bottom: 500, width: 880, height: 460 };
const KEYS = { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false };
const PLAYBOOK = [
  { id: "slant", name: "Quick Slant", type: "pass" },
  { id: "go", name: "Vert Go", type: "pass" },
  { id: "inside", name: "Inside Zone", type: "run" },
  { id: "sweep", name: "HB Sweep", type: "run" }
];

let game = null;
let dragging = null;
let last = 0;
let audioCtx = null;
let musicTimer = null;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rand = (min, max) => Math.random() * (max - min) + min;
const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 8)}`;

async function loadTeams() { return fetch("teams.json").then((r) => r.json()).then((d) => d.teams); }

function createLeague(teamsData) {
  const teams = teamsData.map((t) => ({
    id: uid("t"), city: t.city, name: t.name, conference: t.conference, division: t.division,
    ratings: { offense: t.offense, defense: t.defense, overall: t.overall },
    cap: t.cap, colors: t.colors, roster: [], depthChart: {}, chemistry: 60,
    attendance: 70, ticketRevenue: 120, sponsorship: 50, teamValue: 5000,
    stats: { wins: 0, losses: 0, pf: 0, pa: 0 }
  }));
  const league = { teams, year: 1, week: 1, schedule: [], userTeamId: teams[0].id, standings: [] };
  league.userTeamId = teams.find((t) => t.city === "Buffalo")?.id || teams[0].id;
  generateSimpleSchedule(league);
  return league;
}

function generateSimpleSchedule(league) {
  const weeks = Array.from({ length: 18 }, (_, i) => ({ week: i + 1, games: [] }));
  const ids = league.teams.map((t) => t.id);
  for (let w = 0; w < 18; w += 1) {
    const shuffled = [...ids].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i += 2) {
      if (w > 3 && i === 0 && w % 3 === 0) continue;
      const home = shuffled[i], away = shuffled[i + 1];
      if (away) weeks[w].games.push({ home, away, played: false, result: null });
    }
  }
  league.schedule = weeks;
}

const userTeam = () => game.league.teams.find((t) => t.id === game.league.userTeamId);
const getTeam = (id) => game.league.teams.find((t) => t.id === id);
const currentWeek = () => game.league.schedule[game.league.week - 1];
const userMatch = () => currentWeek()?.games.find((g) => g.home === userTeam().id || g.away === userTeam().id) || null;

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(game)); }
function load() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch { return null; } }

function createGameplay() {
  return { inProgress: false, phase: "select", selectedPlay: null, quarter: 1, clock: 180, down: 1, toGo: 10, yard: 25, us: 0, them: 0, matchup: null, players: [], defenders: [], ballCarrier: null, ball: { x: FIELD.left + 200, y: FIELD.top + 230, vx: 0, vy: 0, active: false, targetId: null }, message: "Select a play" };
}

function spawn() {
  const cy = FIELD.top + FIELD.height / 2;
  game.gameplay.players = [{ id: uid("p"), role: "QB", x: FIELD.left + 130, y: cy, color: "#7ce8ff" }, { id: uid("p"), role: "RB", x: FIELD.left + 114, y: cy + 20, color: "#78ff9f" }, { id: uid("p"), role: "WR", x: FIELD.left + 147, y: cy - 70, color: "#78ff9f" }, { id: uid("p"), role: "WR", x: FIELD.left + 147, y: cy, color: "#78ff9f" }, { id: uid("p"), role: "WR", x: FIELD.left + 147, y: cy + 70, color: "#78ff9f" }];
  game.gameplay.defenders = Array.from({ length: 6 }, (_, i) => ({ id: uid("d"), x: FIELD.left + 260 + rand(0, 100), y: cy + (i - 3) * 45, color: "#ff7b7b" }));
  game.gameplay.ball = { x: game.gameplay.players[0].x, y: game.gameplay.players[0].y, vx: 0, vy: 0, active: false, targetId: null };
}

function beginGame() {
  const m = userMatch();
  if (!m) return game.logs.unshift("Bye week - no user game.");
  game.screen = "gameplay";
  game.gameplay = createGameplay();
  game.gameplay.inProgress = true;
  game.gameplay.matchup = m;
  spawn();
}

function updateGameplay(dt) {
  if (game.screen !== "gameplay" || !game.gameplay.inProgress) return;
  const g = game.gameplay;
  if (["run", "pass", "air"].includes(g.phase)) {
    g.clock -= dt;
    if (g.clock <= 0) { g.quarter += 1; g.clock = 180; if (g.quarter > 4) return finishGame(); }
  }

  const carrier = g.players.find((p) => p.id === g.ballCarrier);
  if (g.phase === "run" && carrier) {
    const rb = userTeam().depthChart?.RB?.starter;
    const speed = ((rb?.speed || 80) / 100) * 170;
    if (KEYS.ArrowUp) carrier.y -= speed * dt;
    if (KEYS.ArrowDown) carrier.y += speed * dt;
    if (KEYS.ArrowLeft) carrier.x -= speed * dt;
    if (KEYS.ArrowRight) carrier.x += speed * dt;
    carrier.x = clamp(carrier.x, FIELD.left, FIELD.right);
    carrier.y = clamp(carrier.y, FIELD.top, FIELD.bottom);
    g.ball.x = carrier.x; g.ball.y = carrier.y;
  }

  const chase = carrier || { x: g.ball.x, y: g.ball.y };
  g.defenders.forEach((d) => { const dx = chase.x - d.x, dy = chase.y - d.y, dist = Math.hypot(dx, dy) + 0.001; d.x += (dx / dist) * 70 * dt; d.y += (dy / dist) * 70 * dt; });

  if (g.ball.active) {
    g.ball.x += g.ball.vx * dt; g.ball.y += g.ball.vy * dt;
    const target = g.players.find((p) => p.id === g.ball.targetId);
    if (target && Math.hypot(target.x - g.ball.x, target.y - g.ball.y) < 12) { g.ball.active = false; g.ballCarrier = target.id; g.phase = "run"; }
  }

  if (carrier) {
    for (const d of g.defenders) if (Math.hypot(d.x - carrier.x, d.y - carrier.y) < 11) { endPlay(); break; }
    if (toYard(carrier.x) >= 100) { g.us += 7; resetDrive(); }
  }
}

const toYard = (x) => Math.floor(((x - FIELD.left) / FIELD.width) * 100);
function resetDrive() { game.gameplay.down = 1; game.gameplay.toGo = 10; game.gameplay.yard = 25; spawn(); }
function endPlay() { game.gameplay.down += 1; if (game.gameplay.down > 4) { game.gameplay.them += Math.random() < 0.6 ? 3 : 7; resetDrive(); } else spawn(); }

function finishGame() {
  const g = game.gameplay, match = g.matchup;
  g.inProgress = false;
  const homeScore = match.home === userTeam().id ? g.us : g.them;
  const awayScore = match.away === userTeam().id ? g.us : g.them;
  applyResult(match, homeScore, awayScore);
  match.played = true; match.result = `${getTeam(match.home).name} ${homeScore} - ${getTeam(match.away).name} ${awayScore}`;

  const win = g.us > g.them;
  applyCoachOutcome(game.coach, { win, loss: !win, mediaPraise: win });
  applyFatigueAndMorale(userTeam(), { gamePlayed: true, win, loss: !win });
  processMediaEvent(game, { type: "game_result", win, starPlayer: userTeam().depthChart.WR?.starter?.name || "your star" });
  trackCareerWeek();
  game.logs.unshift(`Final: ${match.result}`);
  advanceWeek();
  game.screen = "league_hub";
}

function applyResult(match, h, a) {
  const home = getTeam(match.home), away = getTeam(match.away);
  home.stats.pf += h; home.stats.pa += a; away.stats.pf += a; away.stats.pa += h;
  if (h > a) { home.stats.wins += 1; away.stats.losses += 1; } else { away.stats.wins += 1; home.stats.losses += 1; }
}

function simWeek(includeUser = false) {
  currentWeek().games.forEach((gm) => {
    if (gm.played) return;
    if (!includeUser && (gm.home === userTeam().id || gm.away === userTeam().id)) return;
    const h = getTeam(gm.home), a = getTeam(gm.away);
    const hs = Math.max(10, Math.round(h.ratings.offense / 4 + rand(0, 18)));
    const as = Math.max(10, Math.round(a.ratings.offense / 4 + rand(0, 18)));
    applyResult(gm, hs, as); gm.played = true; gm.result = `${h.name} ${hs} - ${a.name} ${as}`;
  });
}

function advanceWeek() {
  simWeek(false);
  game.league.teams.forEach((team) => {
    const injuries = processInjuries(team);
    if (injuries.length && team.id === userTeam().id) injuries.forEach((i) => { game.logs.unshift(`Injury: ${i.player} (${i.severity})`); processMediaEvent(game, { type: "injury", details: `${i.player} (${i.severity})` }); });
    team.chemistry = computeTeamChemistry(team);
    team.ticketRevenue = Math.round(80 + team.attendance * 1.8 + team.stats.wins * 2);
    team.sponsorship = Math.round(40 + team.attendance * 0.5 + team.chemistry * 0.2);
    team.teamValue = Math.round(team.teamValue + team.ticketRevenue * 0.4 + team.sponsorship * 0.7);
  });

  simulateCollegeWeek(game.college);
  processDeclarationsAndPipeline();

  updateStandings();
  if (game.league.week < 18) game.league.week += 1;
  else processOffseason();
  save();
}

function processDeclarationsAndPipeline() {
  const decisions = [];
  game.college.players.forEach((p) => {
    const d = declarationDecision(p, { draftStock: p.overall_rating, playingTime: true, media_hype: p.media_hype, coachRelationship: 70, teamSuccess: 75, schemeFit: 70, disciplineIssue: p.discipline_rating < 55 });
    decisions.push({ player: p.name, decision: d });
  });
  game.college.decisions = decisions.slice(0, 20);

  const scoutingBoard = buildScoutingBoard(game.college.players, game.scoutingReports);
  const pool = buildDraftPool({
    collegePlayers: game.college.players.filter((p) => ["JR", "SR"].includes(p.class)),
    generatedProspects: [{ id: 9001, name: "Rico Vale", position: "CB", overall_rating: 79, potential: 88 }],
    portalPlayers: game.college.transferPortal.map((p, i) => ({ id: 8000 + i, name: p.name, position: p.position, overall_rating: p.overall, potential: p.overall + 8 })),
    jucoPlayers: [{ id: 9101, name: "Ty JUCO", position: "LB", overall_rating: 76, potential: 84 }],
    internationalPlayers: [{ id: 9201, name: "Luca Rossi", position: "TE", overall_rating: 75, potential: 86 }]
  });
  game.pipeline.board = scoutingBoard;
  game.pipeline.pool = rankProspects(pool, scoutingBoard);
  game.pipeline.mockDraft = generateMockDraft(game.pipeline.board, 10);
}

function processOffseason() {
  game.logs.unshift("Offseason processing: retirements, HoF voting, legacy updates.");
  processRetirements();
  processHallOfFame();
  recordSeason(game.history, { year: game.league.year, champion: game.league.standings[0]?.name || "N/A" });
  game.league.year += 1; game.league.week = 1;
  game.league.teams.forEach((t) => { t.stats = { wins: 0, losses: 0, pf: 0, pa: 0 }; });
  generateSimpleSchedule(game.league);
}

function processRetirements() {
  const retired = [];
  game.league.teams.forEach((team) => {
    team.roster = team.roster.filter((p) => {
      const role = team.depthChart[p.position]?.starter?.id === p.id ? "starter" : "backup";
      const context = { injuryHistory: p.injury ? 1 : 0, careerEarnings: p.contract.salary * (p.age - 21), championships: 0, role, personalityTraits: p.personality || [] };
      if (shouldRetire({ ...p, age: p.age || 28, morale: p.morale || 70 }, context)) {
        retired.push({ ...p, narrative: retirementNarrative(p), retireProb: retirementProbability(p, context), retiredYear: game.league.year });
        return false;
      }
      return true;
    });
    team.depthChart = buildDepthChart(team.roster);
  });

  retired.forEach((p) => {
    const rec = ensureCareerRecord(game.careerStats.careersMap, p);
    const legacy = buildLegacyProfile(p, { stats: rec, teams: rec.teams, awards: rec.awards, championships: rec.championships, iconicMoments: rec.iconicMoments, fanReputation: p.popularity || 70, mediaReputation: p.media_hype || 70, eraInfluence: 8 });
    legacy.score = legacyScore(legacy);
    game.legacyProfiles.legacyProfiles.push(legacy);
    game.retiredPlayers.retired.push({ id: p.id, name: p.name, retiredYear: game.league.year, narrative: p.narrative, retireProb: p.retireProb });
    processMediaEvent(game, { type: "scandal", details: `${p.name} retirement sparks GOAT debate` });
  });
}

function processHallOfFame() {
  const candidates = game.legacyProfiles.legacyProfiles
    .filter((l) => {
      const ret = game.retiredPlayers.retired.find((r) => r.id === l.playerId);
      const seasons = l.careerStats?.seasons || 6;
      return ret && eligibleForHof(game.league.year - ret.retiredYear, seasons);
    })
    .map((l) => ({ playerId: l.playerId, profile: l }));

  const vote = runHofVote(candidates, 6);
  vote.inducted.forEach((i) => game.hallOfFame.members.push({ year: game.league.year, ...i }));
  if (vote.inducted.length) {
    game.inductionClasses.classes.push({ year: game.league.year, class: vote.inducted });
    game.tributes = generateTributeEvents(vote.inducted);
    game.history.legacyWeek = scheduleLegacyWeek(userTeam().name, game.league.year);
  }
  updateGoatRankings(game.history, game.legacyProfiles.legacyProfiles);
  game.hofVote = vote;
}

function trackCareerWeek() {
  const team = userTeam();
  [team.depthChart.QB?.starter, team.depthChart.RB?.starter, team.depthChart.WR?.starter].filter(Boolean).forEach((p) => {
    addSeasonStats(game.careerStats.careersMap, p, { yards: Math.round(rand(40, 320)), tds: Math.round(rand(0, 4)), iconicMoment: Math.random() < 0.06 ? "Game-winning drive" : null });
  });
}

function updateStandings() { game.league.standings = [...game.league.teams].sort((a, b) => b.stats.wins - a.stats.wins || (b.stats.pf - b.stats.pa) - (a.stats.pf - a.stats.pa)); }

function renderCanvas() {
  ctx.fillStyle = "#1b7232"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = FIELD.top; y < FIELD.bottom; y += 20) { ctx.fillStyle = (Math.floor((y - FIELD.top) / 20) % 2) ? "#248a3e" : "#1f7d36"; ctx.fillRect(FIELD.left, y, FIELD.width, 20); }
  for (let x = FIELD.left; x <= FIELD.right; x += FIELD.width / 10) { ctx.fillStyle = "#d7f4db"; ctx.fillRect(x, FIELD.top, 2, FIELD.height); }
  if (game.screen !== "gameplay") return splash();
  game.gameplay.players.forEach((p) => pix(p.x, p.y, p.color)); game.gameplay.defenders.forEach((d) => pix(d.x, d.y, d.color));
  ctx.fillStyle = "#6f3900"; ctx.fillRect(game.gameplay.ball.x - 4, game.gameplay.ball.y - 2, 8, 4);
  if (dragging) { ctx.strokeStyle = "#ffe17a"; ctx.beginPath(); ctx.moveTo(dragging.from.x, dragging.from.y); ctx.lineTo(dragging.to.x, dragging.to.y); ctx.stroke(); }
}
function pix(x, y, c) { ctx.fillStyle = c; ctx.fillRect(x - 5, y - 5, 10, 10); }
function splash() {
  const t = userTeam();
  ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = t.colors[0]; ctx.fillRect(140, 110, 680, 320);
  ctx.fillStyle = t.colors[1]; ctx.fillRect(170, 140, 620, 260);
  ctx.fillStyle = "#111"; ctx.font = "36px Courier New"; ctx.fillText("RETRO FOOTBALL MANAGER", 205, 215);
  ctx.font = "18px Courier New"; ctx.fillText(`NFL+College Universe • Year ${game.league.year} Week ${game.league.week}`, 230, 260);
}

function renderPanels() { renderMenu(); renderHud(); renderMainPanel(); renderLogs(); }

function renderMenu() {
  menuPanel.innerHTML = `<h2>League Pages</h2><div class="card">
  <button class="action-btn" data-screen="league_hub">League Hub</button>
  <button class="action-btn" data-screen="standings">Standings Screen</button>
  <button class="action-btn" data-screen="schedule">Team Schedule Screen</button>
  <button class="action-btn" data-screen="profiles">Player Profiles</button>
  <button class="action-btn" data-screen="media">League Media Hub</button>
  <button class="action-btn" data-screen="team_media">Team Media Page</button>
  <button class="action-btn" data-screen="trending">Trending Page</button>
  <button class="action-btn" data-screen="fan_reactions">Fan Reactions Page</button>
  <button class="action-btn" data-screen="news">News Feed</button>
  <button class="action-btn" data-screen="rumors">Rumor Mill</button>
  <button class="action-btn" data-screen="coach">Coach Profile Page</button>
  <button class="action-btn" data-screen="college_hub">College Hub</button>
  <button class="action-btn" data-screen="prospects">Prospect Profiles</button>
  <button class="action-btn" data-screen="draft_board">Draft Board</button>
  <button class="action-btn" data-screen="scouting">Scouting Reports</button>
  <button class="action-btn" data-screen="nil_market">NIL Marketplace</button>
  <button class="action-btn" data-screen="retirement">Retirement Page</button>
  <button class="action-btn" data-screen="legacy">Legacy Profiles</button>
  <button class="action-btn" data-screen="timelines">Career Timelines</button>
  <button class="action-btn" data-screen="hof_gallery">Hall of Fame Gallery</button>
  <button class="action-btn" data-screen="hof_voting">Voting Page</button>
  <button class="action-btn" data-screen="induction">Induction Ceremony Page</button>
  <button class="action-btn" data-screen="legends">Legends Page</button>
  <button class="action-btn" data-screen="all_time">All-Time Rankings</button>
  <button class="action-btn" data-screen="era_compare">Era Comparison Page</button>
  <button class="action-btn" data-screen="gameplay">Play Weekly Game</button>
  <button class="action-btn" id="sim">Sim Week</button></div>`;

  menuPanel.querySelectorAll("[data-screen]").forEach((b) => b.onclick = () => b.dataset.screen === "gameplay" ? beginGame() : (game.screen = b.dataset.screen));
  document.getElementById("sim").onclick = () => { simWeek(true); const win = Math.random() < 0.5; applyCoachOutcome(game.coach, { win, loss: !win }); processMediaEvent(game, { type: "game_result", win, starPlayer: userTeam().depthChart.WR?.starter?.name || "team star" }); advanceWeek(); };

  if (game.screen === "gameplay") {
    const c = document.createElement("div"); c.className = "card";
    c.innerHTML = `<strong>Playbook</strong>${PLAYBOOK.map((p) => `<button class='play-btn' data-play='${p.id}'>${p.name}</button>`).join("")}`;
    menuPanel.appendChild(c);
    c.querySelectorAll("[data-play]").forEach((b) => b.onclick = () => { const pl = PLAYBOOK.find((p) => p.id === b.dataset.play); game.gameplay.selectedPlay = pl; game.gameplay.phase = pl.type === "run" ? "run" : "pass"; game.gameplay.ballCarrier = pl.type === "run" ? game.gameplay.players[1].id : null; });
  }
}

function renderHud() {
  const t = userTeam();
  hudPanel.innerHTML = `<h2>Team HUD</h2><div class="card">
  <div class="stat"><span>Team</span><strong>${t.city} ${t.name}</strong></div>
  <div class="stat"><span>Record</span><strong>${t.stats.wins}-${t.stats.losses}</strong></div>
  <div class="stat"><span>Chemistry</span><strong>${t.chemistry}</strong></div>
  <div class="stat"><span>Attendance</span><strong>${t.attendance}</strong></div>
  <div class="stat"><span>Revenue</span><strong>${t.ticketRevenue}</strong></div>
  <div class="stat"><span>Sponsorship</span><strong>${t.sponsorship}</strong></div>
  <div class="stat"><span>Team Value</span><strong>${t.teamValue}</strong></div>
  </div>`;
}

function renderMainPanel() {
  const screens = {
    league_hub: () => block("League Hub", "Full NFL + college pipeline + legacy universe enabled."),
    standings: () => block("Standings Screen", game.league.standings.map((t, i) => `${i + 1}. ${t.city} ${t.name} ${t.stats.wins}-${t.stats.losses}`)),
    schedule: () => block("Team Schedule Screen", game.league.schedule.map((w) => { const g = w.games.find((x) => x.home === userTeam().id || x.away === userTeam().id); return g ? `W${w.week}: ${getTeam(g.away).name} @ ${getTeam(g.home).name} ${g.result || ''}` : `W${w.week}: BYE`; })),
    profiles: () => block("Player Profiles", userTeam().roster.slice(0, 20).map((p) => `#${p.jersey_number} ${p.position} ${p.name} OVR${p.overall} MOR${p.morale} FAT${p.fatigue} traits:${(p.personality || []).join('/')}`)),
    media: () => block("League Media Hub", game.social.posts.slice(0, 18).map((p) => `[${p.app}] ${p.author}: ${p.text} (${p.hashtags.join(' ')})`)),
    team_media: () => block("Team Media Page", game.social.posts.filter((p) => p.teamId === userTeam().id).slice(0, 15).map((p) => p.text)),
    trending: () => block("Trending Page", game.social.trends.map((t) => `${t.tag} (${t.score})`)),
    fan_reactions: () => block("Fan Reactions Page", game.social.posts.slice(0, 6).flatMap((p) => p.comments.slice(0, 3).map((c) => `${c.author}: ${c.text}`))),
    news: () => block("News Feed", game.social.posts.slice(0, 12).map((p) => `${p.author}: ${p.text}`)),
    rumors: () => block("Rumor Mill", game.social.posts.filter((p) => p.hashtags.includes("#TradeSzn") || p.hashtags.includes("#LockerRoomDrama")).map((p) => p.text)),
    coach: () => block("Coach Profile Page", Object.entries(game.coach).map(([k, v]) => `${k}: ${v}`)),
    college_hub: () => block("College Hub", [`Top Ranking: ${game.college.rankings[0]?.college || 'N/A'}`, `Portal entries: ${game.college.transferPortal.length}`, `Rivalries tracked: ${Object.keys(game.college.rivalryMap).length}`]),
    prospects: () => block("Prospect Profiles", game.college.players.slice(0, 20).map((p) => `${p.name} ${p.college} ${p.position} ${p.class} OVR${p.overall_rating} POT${p.potential}`)),
    draft_board: () => block("Draft Board", game.pipeline.pool.slice(0, 20).map((p, i) => `${i + 1}. ${p.name} (${p.position}) src:${p.source || 'college'}`)),
    scouting: () => block("Scouting Reports", game.pipeline.board.slice(0, 15).map((p) => `${p.name} grade:${p.scoutGrade} risk:${p.riskScore} bust:${Math.round(p.bustProbability * 100)}%`)),
    nil_market: () => block("NIL Marketplace", game.college.players.slice(0, 15).map((p) => { const c = game.college.colleges.find((x) => x.name === p.college); const nil = calculateNIL(p, c); const deal = generateBrandDeals({ ...p, NIL_value: nil }); return `${p.name} $${nil}m ${deal.tier}(${deal.sponsor})`; })),
    retirement: () => block("Retirement Page", userTeam().roster.slice(0, 20).map((p) => `${p.name} retirement odds: ${retirementProbability(p, { injuryHistory: p.injury ? 1 : 0, careerEarnings: p.contract.salary * (p.age - 21), championships: 0, role: 'starter', personalityTraits: p.personality || [] })}%`)),
    legacy: () => block("Legacy Profiles", game.legacyProfiles.legacyProfiles.slice(0, 20).map((l) => `${l.name} legacy:${l.score} champs:${l.championships}`)),
    timelines: () => block("Career Timelines", Object.values(game.careerStats.careersMap).slice(0, 20).map((c) => `${c.name}: ${c.seasons} seasons, ${c.yards} yds, ${c.tds} TD`)),
    hof_gallery: () => block("Hall of Fame Gallery", game.hallOfFame.members.map((m) => `${m.year}: ${m.name} (${m.tier})`)),
    hof_voting: () => block("Voting Page", (game.hofVote?.ballots || []).map((b) => `${b.name} ${b.votePct}% ${b.tier}${b.controversy ? ' (controversy)' : ''}`)),
    induction: () => block("Induction Ceremony Page", (game.inductionClasses.classes.at(-1)?.class || []).map((c) => `${c.name} inducted`)),
    legends: () => block("Legends Page", (game.tributes || []).map((t) => `${t.name} tribute:${t.ceremony} statue:${t.statue}`)),
    all_time: () => block("All-Time Rankings", (game.history.goatRankings || []).slice(0, 20).map((g, i) => `${i + 1}. ${g.name} (${g.score})`)),
    era_compare: () => block("Era Comparison Page", [`Legacy week: ${game.history.legacyWeek?.type || 'N/A'}`, `Seasons logged: ${game.history.seasons.length}`, `Scandals tracked: ${game.history.mediaHistory?.length || 0}`]),
    gameplay: () => block("Gameplay Integration", ["Media + narrative affect morale, chemistry, attendance, revenue, sponsorship, free-agent attraction and trade leverage."])
  };
  (screens[game.screen] || screens.league_hub)();
}

function block(title, lines) {
  const arr = Array.isArray(lines) ? lines : [lines];
  managePanel.innerHTML = `<h2>${title}</h2><div class='card'>${arr.length ? arr.map((l) => `<div class='log-entry'>${l}</div>`).join('') : "<p class='small'>No data yet.</p>"}</div>`;
}

function renderLogs() { logPanel.innerHTML = `<h2>League Log</h2><div class='log'>${game.logs.slice(0, 40).map((l) => `<div class='log-entry'>${l}</div>`).join('')}</div>`; }

function loop(ts) { const dt = Math.min(0.033, (ts - last) / 1000 || 0.016); last = ts; updateGameplay(dt); renderCanvas(); renderPanels(); requestAnimationFrame(loop); }

canvas.addEventListener("mousedown", (e) => { if (game.screen !== "gameplay" || game.gameplay.phase !== "pass") return; const pos = mouse(e); const wr = nearestReceiver(pos.x, pos.y); if (!wr) return; dragging = { from: { x: game.gameplay.players[0].x, y: game.gameplay.players[0].y }, to: pos, receiverId: wr.id }; });
canvas.addEventListener("mousemove", (e) => { if (dragging) dragging.to = mouse(e); });
canvas.addEventListener("mouseup", (e) => { if (!dragging) return; const end = mouse(e), dx = end.x - dragging.from.x, dy = end.y - dragging.from.y, power = clamp(Math.hypot(dx, dy) / 220, 0.4, 1.6); game.gameplay.ball.active = true; game.gameplay.phase = "air"; game.gameplay.ball.targetId = dragging.receiverId; game.gameplay.ball.vx = dx * power; game.gameplay.ball.vy = dy * power; dragging = null; });
const mouse = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height }; };
const nearestReceiver = (x, y) => { const wrs = game.gameplay.players.slice(2); let best = null, d = 30; wrs.forEach((w) => { const dd = Math.hypot(w.x - x, w.y - y); if (dd < d) { d = dd; best = w; } }); return best; };
window.addEventListener("keydown", (e) => { if (e.key in KEYS) KEYS[e.key] = true; });
window.addEventListener("keyup", (e) => { if (e.key in KEYS) KEYS[e.key] = false; });

soundToggle.addEventListener("click", () => { if (audioCtx) return stopMusic(); audioCtx = new (window.AudioContext || window.webkitAudioContext)(); soundToggle.textContent = "🔊 Music On"; const notes = [261.63, 329.63, 392, 523.25, 392, 329.63]; let i = 0; musicTimer = setInterval(() => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = "square"; o.frequency.value = notes[i % notes.length]; g.gain.value = 0.05; o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + .17); i += 1; }, 180); });
function stopMusic() { clearInterval(musicTimer); musicTimer = null; if (audioCtx) audioCtx.close(); audioCtx = null; soundToggle.textContent = "🔈 Music Off"; }
resetSave.addEventListener("click", () => { localStorage.removeItem(STORAGE_KEY); location.reload(); });

async function init() {
  const saved = load();
  if (saved) { game = saved; requestAnimationFrame(loop); return; }

  const [teamsData, players, college, scoutingReports] = await Promise.all([loadTeams(), loadPlayers(), loadCollegeUniverse(), loadScoutingReports()]);
  const league = createLeague(teamsData);
  autoAssignRosters(league.teams, players);
  league.teams.forEach((t) => { t.depthChart = buildDepthChart(t.roster); t.chemistry = computeTeamChemistry(t); });

  const mediaPersonas = generateMediaPersonas();
  const fanPersonas = generateFanPersonas(league.teams);
  const social = createSocialState(mediaPersonas, fanPersonas, league.teams);
  registerPlayerAccounts(social, league.teams);

  college.rivalryMap = buildRivalryMap(college.colleges);
  const transferMoves = processTransferPortal(college);
  const scoutingBoard = buildScoutingBoard(college.players, scoutingReports);
  const pool = buildDraftPool({ collegePlayers: college.players, generatedProspects: [{ id: 9001, name: "Rico Vale", position: "CB", overall_rating: 79, potential: 88 }], portalPlayers: college.transferPortal.map((p, i) => ({ id: 8000 + i, name: p.name, position: p.position, overall_rating: p.overall, potential: p.overall + 8 })) });

  game = {
    screen: "league_hub",
    league,
    social,
    college,
    scoutingReports,
    pipeline: { board: scoutingBoard, pool: rankProspects(pool, scoutingBoard), mockDraft: generateMockDraft(scoutingBoard, 12) },
    gameplay: createGameplay(),
    coach: createCoachProfile(),
    retiredPlayers: { retired: [] },
    legacyProfiles: { legacyProfiles: [] },
    hallOfFame: { members: [] },
    inductionClasses: { classes: [] },
    careerStats: { careersMap: {}, careers: [] },
    history: initHistory(),
    hofVote: { ballots: [], inducted: [], snubs: [] },
    tributes: [],
    logs: ["Initialized NFL + College ecosystem.", `Transfer portal moved ${transferMoves.length} players into the market.`]
  };

  updateStandings();
  save();
  requestAnimationFrame(loop);
}

init();
