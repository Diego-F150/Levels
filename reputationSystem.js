export function createCoachProfile() {
  return {
    name: "Coach Retro",
    reputation: 55,
    mediaPerception: 50,
    fanApproval: 52,
    managementTrust: 60,
    pressure: 35,
    jobSecurity: 72
  };
}

export function applyCoachOutcome(profile, { win = false, loss = false, scandal = false, mediaPraise = false }) {
  if (win) {
    profile.reputation += 2;
    profile.fanApproval += 3;
    profile.managementTrust += 2;
    profile.pressure -= 3;
  }
  if (loss) {
    profile.reputation -= 1;
    profile.fanApproval -= 2;
    profile.managementTrust -= 1;
    profile.pressure += 4;
  }
  if (scandal) {
    profile.mediaPerception -= 5;
    profile.pressure += 8;
  }
  if (mediaPraise) profile.mediaPerception += 3;

  profile.reputation = clamp(profile.reputation);
  profile.mediaPerception = clamp(profile.mediaPerception);
  profile.fanApproval = clamp(profile.fanApproval);
  profile.managementTrust = clamp(profile.managementTrust);
  profile.pressure = clamp(profile.pressure);

  profile.jobSecurity = clamp(Math.round((profile.managementTrust + profile.fanApproval + profile.reputation - profile.pressure) / 3));
}

function clamp(v) {
  return Math.max(0, Math.min(100, v));
}
