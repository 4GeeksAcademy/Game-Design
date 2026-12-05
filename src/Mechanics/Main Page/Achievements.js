
import RockLeeArena from "../../assets/img/RockLeeArena.jpg";
import YoruichiArenaImage from "../../assets/img/Yoruichi.png";
import { addCoins } from "../Currency.js";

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
    reward: 100,
    artwork: RockLeeArena,
  },
  "unyielding-defender": {
    id: "unyielding-defender",
    title: "UNYIELDING DEFENDER",
    category: "COMBAT",
    description: "Stand your ground through 100 successful defensive actions.",
    requirement: "Block or defend successfully 100 times.",
    reward: 1000,
    artwork: YoruichiArenaImage,
  },
  "battle-veteran": {
    id: "battle-veteran",
    title: "BATTLE VETERAN",
    category: "COMBAT",
    description: "Win 25 battles.",
    requirement: "Win 25 battles.",
    reward: 5000,
    artwork: RockLeeArena,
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
