
import RockLeeArena from "../../assets/img/RockLeeArena.jpg";
import YoruichiArenaImage from "../../assets/img/Yoruichi.png";
import { addCoins } from "../Currency.js";
import { skins } from "../Skins.js";

const ACHIEVEMENTS_KEY = "fightersArenaAchievements";

export const ACHIEVEMENTS = {
  "a-new-rival": {
    id: "a-new-rival",
    title: "A NEW RIVAL!",
    category: "STORY MODE",
    description:
      "Your fighting skills have earned Rock Lee's respect.",
    requirement: "Win both battles in Story Mode Level 1.",
    artwork: RockLeeArena,
  },

  "yoruichi-conqueror": {
    id: "yoruichi-conqueror",
    title: "THE SECRET CHAMPION",
    category: "SPECIAL CHALLENGE",
    description: "You defeated Yoruichi and earned her trust.",
    requirement: "Win the hidden Yoruichi challenge on HARD difficulty after winning the Leaderboard Tournament.",
    artwork: YoruichiArenaImage,
  },

  "ranking-champion": {
    id: "ranking-champion",
    title: "LEAGUE LEGEND",
    category: "RANKING TOURNAMENT",
    description: "Finish first in a Leaderboard Tournament.",
    requirement: "Win a Leaderboard Tournament.",
    reward: 100000,
    artwork: YoruichiArenaImage,
  },
  "bracket-champion": {
    id: "bracket-champion",
    title: "BRACKET BREAKER",
    category: "BRACKET TOURNAMENT",
    description: "Claim first place in a 4- or 8-fighter bracket.",
    requirement: "Win a Bracket Tournament.",
    reward: 100000,
    artwork: RockLeeArena,
  },
  "first-victory": {
    id: "first-victory",
    title: "FIRST BLOOD",
    category: "COMBAT",
    description: "Win your first battle.",
    requirement: "Win a battle.",
    reward: 10000,
    artwork: RockLeeArena,
  },
  "first-defense": {
    id: "first-defense",
    title: "GUARD UP!",
    category: "COMBAT",
    description: "Successfully defend against an incoming attack.",
    requirement: "Finish a battle after using a successful defense.",
    reward: 10000,
    artwork: YoruichiArenaImage,
  },
  "unyielding-defender": {
    id: "unyielding-defender",
    title: "UNYIELDING DEFENDER",
    category: "COMBAT",
    description: "Stand your ground through 100 successful defensive actions.",
    requirement: "Block or defend successfully 100 times.",
    reward: 20000,
    artwork: YoruichiArenaImage,
  },
  "battle-veteran": {
    id: "battle-veteran",
    title: "BATTLE VETERAN",
    category: "COMBAT",
    description: "Win 25 battles.",
    requirement: "Win 25 battles.",
    reward: 40000,
    artwork: RockLeeArena,
  },

  "century-club": {
    id: "century-club",
    title: "CENTURY CLUB",
    category: "COMBAT",
    description: "You've proven your skill across a hundred victories.",
    requirement: "Win 100 battles.",
    reward: 100000,
    artwork: RockLeeArena,
  },
  "legendary-warrior": {
    id: "legendary-warrior",
    title: "LEGENDARY WARRIOR",
    category: "COMBAT",
    description: "A thousand victories. An almost unbelievable record.",
    requirement: "Win 1,000 battles.",
    reward: 1000000,
    artwork: YoruichiArenaImage,
  },
  "fortress-1000": {
    id: "fortress-1000",
    title: "FORTRESS",
    category: "COMBAT",
    description: "A thousand successful defensive actions make you difficult to break.",
    requirement: "Successfully defend or evade 1,000 attacks.",
    reward: 150000,
    artwork: YoruichiArenaImage,
  },
  "immovable-wall": {
    id: "immovable-wall",
    title: "THE IMMOVABLE WALL",
    category: "COMBAT",
    description: "Ten thousand successful defensive actions. Nobody gets through.",
    requirement: "Successfully defend or evade 10,000 attacks.",
    reward: 1500000,
    artwork: YoruichiArenaImage,
  },
  "zero-damage-knockout": {
    id: "zero-damage-knockout",
    title: "DIDN'T EVEN GET A HIT IN",
    category: "COMBAT",
    description: "A truly unfortunate performance. You were knocked out without dealing any damage.",
    requirement: "Lose a battle after dealing zero damage to the opponent.",
    reward: 10000,
    artwork: RockLeeArena,
  },
  "attack-collector": {
    id: "attack-collector",
    title: "NEW TRICK",
    category: "COLLECTION",
    description: "Add a new move to your inventory.",
    requirement: "Purchase and permanently unlock an attack.",
    reward: 50000,
    artwork: RockLeeArena,
  },
  "first-skin": {
    id: "first-skin",
    title: "FRESH LOOK",
    category: "COLLECTION",
    description: "Your collection gets its first alternate look.",
    requirement: "Obtain at least one skin.",
    artwork: YoruichiArenaImage,
  },
  "skin-completionist": {
    id: "skin-completionist",
    title: "THE ULTIMATE COLLECTION",
    category: "COLLECTION",
    description: "Every released skin is yours. A truly complete collection.",
    requirement: "Own every skin currently released in Wild Cards.",
    reward: 10000000,
    artwork: YoruichiArenaImage,
  },

  // Future achievements go here.
};

export function getUnlockedAchievements() {
  try {
    const saved = localStorage.getItem(ACHIEVEMENTS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function unlockAchievement(achievementId) {
  if (!ACHIEVEMENTS[achievementId]) {
    console.warn(`Achievement "${achievementId}" does not exist.`);
    return false;
  }

  const unlocked = getUnlockedAchievements();

  // Prevent duplicate achievements.
  if (unlocked.includes(achievementId)) {
    return false;
  }

  const updated = [...unlocked, achievementId];

  localStorage.setItem(
    ACHIEVEMENTS_KEY,
    JSON.stringify(updated)
  );

  window.dispatchEvent(new Event("achievementsUpdated"));

  return true;
}


const ACHIEVEMENT_CLAIMS_KEY = "fightersArenaAchievementClaims";

export function getClaimedAchievementRewards() {
  try {
    const saved = localStorage.getItem(ACHIEVEMENT_CLAIMS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function claimAchievementReward(achievementId) {
  const achievement = ACHIEVEMENTS[achievementId];
  if (!achievement || !getUnlockedAchievements().includes(achievementId)) return false;
  const claimed = getClaimedAchievementRewards();
  if (claimed.includes(achievementId)) return false;
  const amount = Math.max(0, Number(achievement.reward) || 0);
  if (amount > 0) addCoins(amount);
  localStorage.setItem(ACHIEVEMENT_CLAIMS_KEY, JSON.stringify([...claimed, achievementId]));
  window.dispatchEvent(new Event("achievementsUpdated"));
  return true;
}

const ACHIEVEMENT_STATS_KEY = "fightersArenaAchievementStats";

export function syncSkinCollectionAchievements(ownedCount) {
  try {
    const current = JSON.parse(localStorage.getItem(ACHIEVEMENT_STATS_KEY) || "{}");
    const nextCount = Math.max(
      Math.max(0, Number(current.skinsOwned) || 0),
      Math.max(0, Number(ownedCount) || 0),
    );
    localStorage.setItem(
      ACHIEVEMENT_STATS_KEY,
      JSON.stringify({ ...current, skinsOwned: nextCount }),
    );
    if (nextCount >= 1) unlockAchievement("first-skin");
    if (nextCount >= skins.length) unlockAchievement("skin-completionist");
    return nextCount;
  } catch {
    return 0;
  }
}

export function recordAchievementStat(stat, amount = 1) {
  try {
    const current = JSON.parse(localStorage.getItem(ACHIEVEMENT_STATS_KEY) || "{}");
    const next = { ...current, [stat]: Math.max(0, Number(current[stat]) || 0) + Math.max(0, Number(amount) || 0) };
    localStorage.setItem(ACHIEVEMENT_STATS_KEY, JSON.stringify(next));
    if (stat === "wins" && next.wins >= 1) unlockAchievement("first-victory");
    if (stat === "wins" && next.wins >= 25) unlockAchievement("battle-veteran");
    if (stat === "wins" && next.wins >= 100) unlockAchievement("century-club");
    if (stat === "wins" && next.wins >= 1000) unlockAchievement("legendary-warrior");
    if (stat === "defenses" && next.defenses >= 1) unlockAchievement("first-defense");
    if (stat === "defenses" && next.defenses >= 100) unlockAchievement("unyielding-defender");
    if (stat === "defenses" && next.defenses >= 1000) unlockAchievement("fortress-1000");
    if (stat === "defenses" && next.defenses >= 10000) unlockAchievement("immovable-wall");
    if (stat === "attacksPurchased" && next.attacksPurchased >= 1) unlockAchievement("attack-collector");
    if (stat === "skinsOwned" && next.skinsOwned >= 1) unlockAchievement("first-skin");
    if (stat === "skinsOwned" && next.skinsOwned >= skins.length) unlockAchievement("skin-completionist");
    return next[stat];
  } catch {
    return 0;
  }
}
