const HASHTAGS = {
  win: ["#VictoryMonday", "#CoachMasterclass", "#MVP", "#DynastyWatch"],
  loss: ["#FireTheCoach", "#FraudWatch", "#PlaycallDisaster"],
  trade: ["#TradeSzn", "#WhoWonTheDeal"],
  draft: ["#DraftNight", "#StealOrReach"],
  injury: ["#NextManUp", "#BrutalInjury"],
  scandal: ["#LockerRoomDrama", "#LeagueChaos"],
  contract: ["#BagSecured", "#CapCrunch"]
};

export function makeReactionPosts(event, context) {
  const out = [];
  if (event.type === "game_result") {
    if (event.win) {
      out.push({ type: "media", text: `${context.teamName} looked unstoppable tonight. Coach made all the right calls.`, hashtags: HASHTAGS.win });
      out.push({ type: "fan", text: `Fans are chanting MVP after ${event.starPlayer}.`, hashtags: ["#MVP", "#GOAT"] });
    } else {
      out.push({ type: "media", text: `${context.teamName} offense stalled all game. Fans furious at late play-calls.`, hashtags: HASHTAGS.loss });
      out.push({ type: "fan", text: `That 4th quarter meltdown was painful.`, hashtags: ["#FireTheCoach"] });
    }
  }

  if (event.type === "trade") {
    out.push({ type: "media", text: `Blockbuster rumor mill explodes after ${event.details}.`, hashtags: HASHTAGS.trade });
  }

  if (event.type === "draft") {
    out.push({ type: "media", text: `Draft board shaken: ${event.details}.`, hashtags: HASHTAGS.draft });
  }

  if (event.type === "injury") {
    out.push({ type: "media", text: `Breaking injury update: ${event.details}.`, hashtags: HASHTAGS.injury });
  }

  if (event.type === "scandal") {
    out.push({ type: "media", text: `Rumor mill heating up around ${event.details}.`, hashtags: HASHTAGS.scandal });
  }

  if (event.type === "contract") {
    out.push({ type: "media", text: `${event.details} signed a major deal.`, hashtags: HASHTAGS.contract });
  }

  return out;
}
