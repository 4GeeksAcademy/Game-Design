export const LEADERBOARD_TOURNAMENT_KEY = "wildCardsLeaderboardTournament";
export const LEADERBOARD_TOURNAMENT_REWARDS = {
  1: 250000, 2: 175000, 3: 125000, 4: 100000,
  5: 80000, 6: 65000, 7: 50000, 8: 40000,
  9: 30000, 10: 25000, 11: 20000, 12: 15000,
  13: 10000, 14: 7500, 15: 5000, 16: 0,
};
export const LEADERBOARD_CHALLENGE_BONUS = 3;

export function awardLeaderboardChallengeBonus(participants, winnerId) {
  if (!winnerId) return participants;
  return participants.map((fighter) => fighter.id === winnerId
    ? { ...fighter, points: (Number(fighter.points) || 0) + LEADERBOARD_CHALLENGE_BONUS }
    : fighter);
}

export const LEADERBOARD_CHALLENGES = [
  { id: "damage", title: "DAMAGE DOMINATOR", description: "Deal the most total damage this phase.", metric: "damage" },
  { id: "hits", title: "PRECISION STRIKER", description: "Land the most successful attacks this phase.", metric: "hits" },
  { id: "wins", title: "WIN STREAK", description: "Earn the most match victories this phase.", metric: "wins" },
];

export function rollLeaderboardChallenge() {
  return LEADERBOARD_CHALLENGES[Math.floor(Math.random() * LEADERBOARD_CHALLENGES.length)];
}

export function getLeaderboardChallengeWinner(participants, challenge) {
  if (!challenge) return null;
  return [...participants]
    .filter((fighter) => !fighter.eliminated)
    .sort((a, b) =>
      (Number(b.phaseStats?.[challenge.metric]) || 0) -
      (Number(a.phaseStats?.[challenge.metric]) || 0) ||
      (b.points - a.points)
    )[0] ?? null;
}

export const LEADERBOARD_PHASES = [
  { id: "qualifying", label: "QUALIFYING ROUND", matches: 4, roundLimit: 5, eliminate: 2 },
  { id: "phase-2", label: "SECOND PHASE", matches: 3, roundLimit: 7, eliminate: 2 },
  { id: "phase-3", label: "THIRD PHASE", matches: 3, roundLimit: 10, eliminate: 4 },
  { id: "phase-4", label: "FOURTH PHASE", matches: 2, roundLimit: 10, eliminate: 2 },
];

export function loadLeaderboardTournament() {
  try {
    const saved = localStorage.getItem(LEADERBOARD_TOURNAMENT_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export function saveLeaderboardTournament(tournament) {
  try {
    if (tournament) localStorage.setItem(LEADERBOARD_TOURNAMENT_KEY, JSON.stringify(tournament));
    else localStorage.removeItem(LEADERBOARD_TOURNAMENT_KEY);
  } catch (error) {
    console.error("[Leaderboard Tournament] Could not save progress:", error);
  }
}

export function getLeaderboardStandings(participants) {
  return [...participants].sort((a, b) =>
    (b.points - a.points) ||
    (b.wins - a.wins) ||
    (a.seed - b.seed)
  );
}

export function createLeaderboardTournament(player, eligibleFighters) {
  if (!player || eligibleFighters.length !== 16) {
    throw new Error("The leaderboard tournament requires exactly 16 participants.");
  }
  const chosen = [...eligibleFighters];
  const uniqueIds = new Set(chosen.map((fighter) => fighter.id));
  if (uniqueIds.size !== 16) {
    throw new Error("Tournament entrants must be 16 unique fighters.");
  }
  if (chosen.some((fighter) => fighter.id === "yoruichi" || fighter.isSecretUnlock)) {
    throw new Error("Yoruichi is reserved for the secret champion challenge.");
  }
  if (!chosen.some((fighter) => fighter.id === player.id)) {
    throw new Error("The selected player fighter is not eligible for this tournament.");
  }
  const participants = chosen.map((fighter, index) => ({
    id: fighter.id,
    name: fighter.data?.name || fighter.name || fighter.id,
    image: fighter.image || fighter.data?.image || "",
    points: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    damageDealt: 0,
    phaseStats: { damage: 0, hits: 0, wins: 0 },
    seed: index,
    isPlayer: fighter.id === player.id,
    eliminated: false,
    difficulty: fighter.id === player.id ? "PLAYER" : ["Easy", "Normal", "Hard"][Math.floor(Math.random() * 3)],
  }));
  return {
    id: `league-${Date.now().toString(36)}`,
    status: "ready",
    participants,
    phaseIndex: 0,
    matchDay: 0,
    matchDayStarted: false,
    pendingHumanMatch: null,
    completedMatchIds: [],
    pairHistory: [],
    specialBlock: null,
    phaseChallenge: rollLeaderboardChallenge(),
    challengeHistory: [],
    rewardClaimed: false,
    createdAt: new Date().toISOString(),
  };
}

function pairKey(one, two) {
  return [one.id, two.id].sort().join("::");
}

export function createLeaderboardPairings(participants, pairHistory = []) {
  // Pair adjacent positions in the live standings: 1st vs 2nd, 3rd vs 4th,
  // and so on. Pair history must not pull a fighter away from their adjacent
  // rank; the leaderboard position determines the opponent every matchday.
  const active = getLeaderboardStandings(participants.filter((fighter) => !fighter.eliminated));
  if (active.length % 2 !== 0) {
    throw new Error("Tournament matchmaking stopped: an odd number of active fighters would create a bye.");
  }
  const pairings = [];
  for (let index = 0; index < active.length; index += 2) {
    const first = active[index];
    const second = active[index + 1];
    pairings.push({
      id: `match-${first.id}-${second.id}-${pairings.length}`,
      fighterIds: [first.id, second.id],
    });
  }
  return pairings;
}

export function applyLeaderboardMatch(participants, fighterOneId, fighterTwoId, result) {
  const one = participants.find((fighter) => fighter.id === fighterOneId);
  const two = participants.find((fighter) => fighter.id === fighterTwoId);
  if (!one || !two) return participants;
  one.phaseStats = { damage: 0, hits: 0, wins: 0, ...(one.phaseStats || {}) };
  two.phaseStats = { damage: 0, hits: 0, wins: 0, ...(two.phaseStats || {}) };
  if (result.draw) {
    one.points += 3; two.points += 3;
    one.draws += 1; two.draws += 1;
  } else if (result.winnerId === one.id) {
    one.points += 5; two.points += 1;
    one.wins += 1; two.losses += 1;
    one.phaseStats.wins += 1;
  } else {
    two.points += 5; one.points += 1;
    two.wins += 1; one.losses += 1;
    two.phaseStats.wins += 1;
  }
  const damageOne = Math.max(0, Number(result.damageOne) || 0);
  const damageTwo = Math.max(0, Number(result.damageTwo) || 0);
  one.damageDealt += damageOne;
  two.damageDealt += damageTwo;
  one.phaseStats.damage += damageOne;
  two.phaseStats.damage += damageTwo;
  one.phaseStats.hits += Math.max(0, Number(result.hitsOne) || 0);
  two.phaseStats.hits += Math.max(0, Number(result.hitsTwo) || 0);
  return participants;
}

export function getLeaderboardPhase(tournament) {
  if (tournament.phaseIndex < LEADERBOARD_PHASES.length) return LEADERBOARD_PHASES[tournament.phaseIndex];
  return tournament.specialBlock || { id: "special", label: "CHAMPIONSHIP PHASE", matches: 2, roundLimit: 10, eliminate: 2 };
}

export function getLeaderboardEliminationCount(tournament) {
  if (tournament.phaseIndex < LEADERBOARD_PHASES.length) return LEADERBOARD_PHASES[tournament.phaseIndex].eliminate;
  return tournament.specialBlock?.eliminate ?? 2;
}
