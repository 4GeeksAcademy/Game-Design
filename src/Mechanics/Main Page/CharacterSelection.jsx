import React, { useEffect, useId, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getCharacterImage } from "../SkinManager.js";
import StageSelect from "./StageSelect.jsx";
import { storyExpressions } from "./Story/StoryExpressions.js";
import { storyBackgrounds } from "./Story/StoryBackgrounds.js";
import { preloadStoryImages } from "./Story/PreloadStoryImages.js";
import { loadKeybinds, normalizeKey } from "./keybinds.js";
import Toga from "../All_Character_Stats/TogaStats.js";
import TogaImage from "../../assets/img/Toga.png";
import { Kenpachi } from "../All_Character_Stats/KempachiStats.js";
import KenpachiImage from "../../assets/img/Kenpachi.png";
import Hinata from "../All_Character_Stats/HinataStats.js";
import HinataImage from "../../assets/img/Hinata.png";
import Goku from "../All_Character_Stats/GokuStats.js";
import GokuImage from "../../assets/img/Goku.jpeg";
import mina from "../All_Character_Stats/Mina_AshidoStats.js";
import minaArena from "../../assets/img/MinaAshidoArena.jpg";
import rockLee from "../All_Character_Stats/Rock_LeeStats.js";
import RockLeeArena from "../../assets/img/RockLeeArena.jpg";
import Usopp from "../All_Character_Stats/UsoppStats.js";
import UsoppArenaImage from "../../assets/img/UsoppArena.png";
import Chad from "../All_Character_Stats/ChadStats.js";
import ChadImage from "../../assets/img/Chad.jpeg";
import Picolo from "../All_Character_Stats/PicoloStats.js";
import PicoloImage from "../../assets/img/picolo.jpg";
import TenTen from "../All_Character_Stats/TenTenStats.js";
import TenTenImage from "../../assets/img/Tenten.jpg";
import Kirishima from "../All_Character_Stats/KirishimaStats.js";
import KirishimaImage from "../../assets/img/Kirishima.png";
import Ochaco from "../All_Character_Stats/OchacoStats.js";
import OchacoArenaImage from "../../assets/img/Ochaco.png";
import Luffy from "../All_Character_Stats/LuffyStats.js";
import LuffyArenaImage from "../../assets/img/Luffy.png";
import Ichigo from "../All_Character_Stats/IchigoStats.js";
import IchigoArenaImage from "../../assets/img/Ichigo.png";
import Naruto from "../All_Character_Stats/NarutoStats.js";
import NarutoArenaImage from "../../assets/img/Naruto.png";
import Tsunade from "../All_Character_Stats/TsunadeStats.js";
import Shizune from "../All_Character_Stats/ShizuneStats.js";
import Bakugo from "../All_Character_Stats/BakugoStats.js";
import TsunadeArenaImage from "../../assets/img/Tsunade.png";
import Yoruichi from "../All_Character_Stats/YoruichiStats.js";
import YoruichiArenaImage from "../../assets/img/Yoruichi.png";

import { getUnlockedCharacters } from "../Currency.js";
import { getAttackSlotLimit, getEquippedAttacks } from "../AttackLoadouts.js";

import "./CharacterSelection.css";

export const roster = [
  {
    id: "bakugo",
    image: Bakugo.image,
    data: Bakugo,
    color: "bakugo",
    description: "THE EXPLOSION HERO",
    isSecretUnlock: true,
  },
  {
    id: "luffy",
    image: LuffyArenaImage,
    data: Luffy,
    color: "luffy",
    description: "RUBBER TEEN",
  },
  {
    id: "ichigo",
    image: IchigoArenaImage,
    data: Ichigo,
    color: "ichigo",
    description: "THE SUBSTITUTE SOUL REAPER",
  },
  {
    id: "naruto",
    image: NarutoArenaImage,
    data: Naruto,
    color: "naruto",
    description: "THE NINE TAILS JINCHURIKI",
  },
  {
    id: "tsunade",
    image: TsunadeArenaImage,
    data: Tsunade,
    color: "tsunade",
    description: "THE LEGENDARY SANNIN",
  },
  {
    id: "shizune",
    image: Shizune.image,
    data: Shizune,
    color: "shizune",
    description: "THE MEDICAL NINJA",
  },
  {
    id: "mina",
    image: minaArena,
    data: mina,
    color: "mina",
    description: "THE ACID FIGHTER",
  },
  {
    id: "rockLee",
    image: RockLeeArena,
    data: rockLee,
    color: "lee",
    description: "THE TAIJUTSU SPECIALIST",
  },
  {
    id: "usopp",
    image: UsoppArenaImage,
    data: Usopp,
    color: "usopp",
    description: "SNIPER KING",
  },
  {
    id: "chad",
    image: ChadImage,
    data: Chad,
    color: "Chad",
    description: "DEADLY STRIKER",
  },
  {
    id: "picolo",
    image: PicoloImage,
    data: Picolo,
    color: "Picolo",
    description: "REGENERATION EXPERT",
  },
  {
    id: "tenten",
    image: TenTenImage,
    data: TenTen,
    color: "TenTen",
    description: "WEAPONS SPECIALIST",
  },
  {
    id: "kirishima",
    image: KirishimaImage,
    data: Kirishima,
    color: "Kirishima",
    description: "HARDEN",
  },
  {
    id: "ochaco",
    image: OchacoArenaImage,
    data: Ochaco,
    color: "ochaco",
    description: "UGRAVITY",
  },
  {
    id: "yoruichi",
    image: YoruichiArenaImage,
    data: Yoruichi,
    color: "yoruichi",
    description: "THE THUNDER GOD",
    isSecretUnlock: true,
  },
  // =====================================
  // FESTIVAL SECRET CHARACTERS
  // =====================================

  {
    id: "goku",
    image: GokuImage,
    data: Goku,
    color: "goku",
    description: "THE SAIYAN WARRIOR",
    isFestivalSecret: true,
  },
  {
    id: "kenpachi",
    image: KenpachiImage,
    data: Kenpachi,
    color: "kenpachi",
    description: "THE BLOODTHIRSTY SWORDSMAN",
    isFestivalSecret: true,
  },
  {
    id: "toga",
    image: TogaImage,
    data: Toga,
    color: "toga",
    description: "THE LOVABLE VILLAIN",
    isFestivalSecret: true,
  },
  {
    id: "hinata",
    image: HinataImage,
    data: Hinata,
    color: "hinata",
    description: "THE GENTLE FIST",
    isFestivalSecret: true,
  },
].map((fighter) => ({ ...fighter, attackSlots: getAttackSlotLimit(fighter.data) }));

function FighterStats({ fighter }) {
  const stats = fighter.data;
  const [showStatGuide, setShowStatGuide] = useState(false);
  const statGuideId = useId();

  const statBars = [
    {
      name: "HEALTH",
      value: stats.health,
      maximum: 200,
      color: "health",
    },
    {
      name: "MANA",
      value: stats.maximumMana,
      maximum: 200,
      color: "mana",
    },
    {
      name: "DEFENSE",
      value:
        typeof stats.defense === "number"
          ? stats.defense
          : (stats.defense?.amount ?? 0),
      maximum: 100,
      color: "defense",
    },
    {
      name: "EVASION",
      value: stats.agility,
      maximum: 100,
      color: "agility",
    },
    {
      name: "MANA REGEN",
      value: stats.manaRegen ?? 0,
      maximum: 100,
      color: "mana-regen",
    },
  ];

  return (
    <div className={`roster-fighter-info ${fighter.color}`}>
      <div className="roster-fighter-layout">
        <div className="roster-fighter-portrait">
          <img
            src={getCharacterImage(fighter.id, fighter.image)}
            alt={stats.name}
          />
        </div>

        <div className="roster-fighter-details">
          <p className="roster-fighter-description">{fighter.description}</p>
          <h2>{stats.name}</h2>
        </div>
      </div>

      <div className="roster-stat-list">
        {statBars.map((stat) => {
          const percentage = Math.min(
            100,
            Math.max(0, (stat.value / stat.maximum) * 100),
          );

          return (
            <div className="roster-stat" key={stat.name}>
              <div className="roster-stat-heading">
                <span>{stat.name}</span>
                <strong>
                  {stat.value}/{stat.maximum}
                </strong>
              </div>

              <div
                className={`roster-stat-track ${stat.color}`}
                role="progressbar"
                aria-label={stat.name}
                aria-valuenow={stat.value}
                aria-valuemin={0}
                aria-valuemax={stat.maximum}
              >
                <div
                  className="roster-stat-fill"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="roster-stat-guide">
        <button
          type="button"
          className="roster-stat-guide-toggle"
          aria-expanded={showStatGuide}
          aria-controls={statGuideId}
          onClick={() => setShowStatGuide((current) => !current)}
        >
          <span>STAT GUIDE</span>
          <span className="roster-stat-guide-indicator" aria-hidden="true">
            {showStatGuide ? "−" : "+"}
          </span>
        </button>

        {showStatGuide && (
          <div
            className="roster-stat-explanations"
            id={statGuideId}
            aria-label="What the fighter stats mean"
          >
            <p><strong>HEALTH</strong> How much damage this fighter can take before being knocked out.</p>
            <p><strong>MANA</strong> The resource spent to use attacks. Stronger moves often require more mana.</p>
            <p><strong>DEFENSE</strong> Reduces the impact of incoming attacks, helping this fighter withstand damage.</p>
            <p><strong>EVASION</strong> Gives this fighter a chance to completely avoid an incoming attack, including its damage and attached debuffs or dangerous effects.</p>
            <p><strong>MANA REGEN</strong> Shows how much mana is restored at the start of each turn.</p>
            <p><strong>ATTACKS AVAILABLE</strong> {stats.attacks.length} equipped attacks can currently be selected out of {fighter.attackSlots} available attack slots. A smaller selection makes it harder to build combos and leave opponents vulnerable.</p>
          </div>
        )}
      </div>

      <div className="roster-moves">
        <p>SPECIAL MOVES · {stats.attacks.length}/{fighter.attackSlots} ATTACKS AVAILABLE</p>
        {stats.attacks.map((attack) => (
          <span key={attack.name}>{attack.name}</span>
        ))}
      </div>
    </div>
  );
}

function CharacterSelection() {
  const navigate = useNavigate();
  const location = useLocation();

  const levelConfig = location.state ?? {};

  const isStoryMode = levelConfig.gameMode === "story";

  const teamSize = levelConfig.teamSize ?? "1v1";
  const difficulty = levelConfig.difficulty ?? "Normal";
  const teamControl = levelConfig.teamControl ?? "single-player";
  const localPvP = Boolean(levelConfig.localPvP);

  const storyOpponentIds = isStoryMode
    ? (levelConfig.opponentTeamIds ??
      (levelConfig.opponentId ? [levelConfig.opponentId] : []))
    : [];

  const storyOpponentId = storyOpponentIds[0] ?? null;

  useEffect(() => {
    // Match the Story Level 1 preload pattern: warm all character, expression,
    // and stage artwork while the player is still on character selection.
    preloadStoryImages(storyBackgrounds, storyExpressions, roster);
  }, []);

  const [unlockedIds, setUnlockedIds] = useState(() => getUnlockedCharacters());

  // const requiredFighters =
  // teamSize !== "2v2"
  //   ? 1
  //   : teamControl === "cpu-assist"
  //     ? 1
  //     : 2;
  // Story encounters can override the standard team-size rules.
  const isStoryOneVsTwo = isStoryMode && levelConfig.storyMatchType === "1v2";

  const requiredFighters = isStoryOneVsTwo ? 1 : teamSize === "2v2" ? 2 : 1;

  // A 1v2 story encounter has one player fighter and two opponents.
  const cpuFighterCount = isStoryOneVsTwo ? 2 : requiredFighters;

  const [selectedIndices, setSelectedIndices] = useState(() => (location.state?.resumePlayerIds ?? []).map(id => roster.findIndex(f => f.id === id)).filter(index => index >= 0));
  const [player2Indices, setPlayer2Indices] = useState(() => (location.state?.resumePlayer2Ids ?? []).map(id => roster.findIndex(f => f.id === id)).filter(index => index >= 0));
  const [player2SelectedIndex, setPlayer2SelectedIndex] = useState(() => {
    const unlocked = getUnlockedCharacters();
    const resumed = roster.findIndex((fighter) => fighter.id === location.state?.resumePlayer2SelectedId && unlocked.includes(fighter.id));
    const index = resumed >= 0 ? resumed : roster.findIndex((fighter) => unlocked.includes(fighter.id));
    return index >= 0 ? index : 0;
  });
  const [activeSelectingPlayer, setActiveSelectingPlayer] = useState(location.state?.resumeActiveSelectingPlayer ?? "player1");
  const [pvpConfirmed, setPvpConfirmed] = useState({ player1: false, player2: false });
  const [attackGateNotice, setAttackGateNotice] = useState(null);
  const [attackGateClosing, setAttackGateClosing] = useState(false);

  const [cpuIndices, setCpuIndices] = useState(() => {
    if (levelConfig.gameMode !== "story" || !levelConfig.opponentId) {
      return [];
    }

    const opponentIds =
      levelConfig.gameMode === "story"
        ? (levelConfig.opponentTeamIds ??
          (levelConfig.opponentId ? [levelConfig.opponentId] : []))
        : [];

    return opponentIds
      .map((id) => roster.findIndex((fighter) => fighter.id === id))
      .filter((index) => index >= 0);
  });
  const [selectedIndex, setSelectedIndex] = useState(() => {
    const unlocked = getUnlockedCharacters();

    const resumedIndex = roster.findIndex((fighter) => fighter.id === location.state?.resumeSelectedId && unlocked.includes(fighter.id));
    if (resumedIndex >= 0) return resumedIndex;
    const firstSelectable = roster.findIndex(
      (fighter) =>
        unlocked.includes(fighter.id) &&
        !(
          location.state?.gameMode === "story" &&
          fighter.id === location.state?.opponentId
        ),
    );

    return firstSelectable >= 0 ? firstSelectable : 0;
  });

  const [playerAnimationKey, setPlayerAnimationKey] = useState(0);
  const [cpuAnimationKey, setCpuAnimationKey] = useState(0);
  const [phase, setPhase] = useState("player");
  const [characterChosenCountdown, setCharacterChosenCountdown] = useState(null);

  const selectedFighters = selectedIndices.map((index) => roster[index]);
  const player2Fighters = player2Indices.map((index) => roster[index]);

  // const selectedFighter = roster[selectedIndex];

  const cpuFighters = cpuIndices.map((index) => roster[index]);

  // const cpuIndex = cpuIndices[0] ?? null;
  // const cpuFighter = cpuFighters[0] ?? null;

  // Keep the existing single-fighter preview working.
  // const previewFighter = selectedFighter;

  useEffect(() => {
    const updateUnlocks = () => {
      setUnlockedIds(getUnlockedCharacters());
    };

    window.addEventListener("unlocksUpdated", updateUnlocks);

    return () => {
      window.removeEventListener("unlocksUpdated", updateUnlocks);
    };
  }, []);

  const isUnlocked = (fighter) => unlockedIds.includes(fighter.id);
  const visibleRoster = roster
    .map((fighter, index) => ({ fighter, index }))
    .filter(({ fighter }) =>
      (!fighter.isFestivalSecret || isUnlocked(fighter)) &&
      (!fighter.isSecretUnlock || isUnlocked(fighter))
    );

  const changeFighter = (direction, playerId = "player1") => {
    if (phase !== "player" || (localPvP && pvpConfirmed[playerId])) return;
    const currentIndex = playerId === "player2" ? player2SelectedIndex : selectedIndex;
    const otherTeam = playerId === "player2" ? selectedIndices : player2Indices;
    let nextIndex = currentIndex;
    for (let step = 0; step < roster.length; step += 1) {
      nextIndex = (nextIndex + direction + roster.length) % roster.length;
      const fighter = roster[nextIndex];
      if (isUnlocked(fighter) && !otherTeam.includes(nextIndex) &&
        (!isStoryMode || !storyOpponentIds.includes(fighter.id))) break;
    }
    if (playerId === "player2") {
      setPlayer2SelectedIndex(nextIndex);
      if (localPvP && requiredFighters === 1 && !pvpConfirmed.player2) setPlayer2Indices([nextIndex]);
    } else {
      setSelectedIndex(nextIndex);
      if (requiredFighters === 1 && (!localPvP || !pvpConfirmed.player1)) setSelectedIndices([nextIndex]);
    }
    setPlayerAnimationKey((key) => key + 1);
  };

  const togglePvpFighter = (index, playerId) => {
    if (phase !== "player" || pvpConfirmed[playerId]) return;
    const fighter = roster[index];
    if (!isUnlocked(fighter)) { navigate("/shop"); return; }
    if (playerId === "player1") {
      if (player2Indices.includes(index)) return;
      setSelectedIndex(index);
      setSelectedIndices((current) => current.includes(index)
        ? current.filter((item) => item !== index)
        : current.length < requiredFighters ? [...current, index] : current);
    } else {
      if (selectedIndices.includes(index)) return;
      setPlayer2SelectedIndex(index);
      setPlayer2Indices((current) => current.includes(index)
        ? current.filter((item) => item !== index)
        : current.length < requiredFighters ? [...current, index] : current);
    }
    setActiveSelectingPlayer(playerId);
    setPlayerAnimationKey((key) => key + 1);
  };

  const getFightersMissingAttacks = (indices) => indices
    .map((index) => roster[index])
    .filter((fighter) => {
      if (!fighter?.data) return true;
      return getEquippedAttacks(fighter.id, fighter.data.attacks ?? [], fighter.data.slot).length < 3;
    });

  const showAttackRequirement = (indices, playerLabel = "PLAYER") => {
    const missing = getFightersMissingAttacks(indices);
    if (missing.length === 0) return false;
    const names = missing.map((fighter) => fighter?.data?.name ?? "Selected fighter");
    setAttackGateNotice({
      title: "YOUR DECK ISN'T READY!",
      message: `${playerLabel}: ${names.join(", ")} ${names.length === 1 ? "needs" : "need"} at least 3 equipped attacks before entering the arena.`,
    });
    return true;
  };

  const dismissAttackGate = () => {
    if (attackGateClosing) return;
    setAttackGateClosing(true);
    window.setTimeout(() => {
      setAttackGateNotice(null);
      setAttackGateClosing(false);
    }, 360);
  };

  useEffect(() => {
    if (!attackGateNotice) return undefined;
    const closeTimer = window.setTimeout(() => {
      setAttackGateClosing(true);
      window.setTimeout(() => {
        setAttackGateNotice(null);
        setAttackGateClosing(false);
      }, 360);
    }, 3840);
    return () => window.clearTimeout(closeTimer);
  }, [attackGateNotice]);

  const confirmPvpSelection = (playerId) => {
    const selection = playerId === "player1" ? selectedIndices : player2Indices;
    if (!localPvP || phase !== "player" || pvpConfirmed[playerId] ||
      selection.length !== requiredFighters) return;
    if (showAttackRequirement(selection, playerId === "player1" ? "PLAYER 1" : "PLAYER 2")) return;
    setPvpConfirmed((current) => ({ ...current, [playerId]: true }));
    const otherPlayer = playerId === "player1" ? "player2" : "player1";
    if (pvpConfirmed[otherPlayer]) setPhase("pvp-confirmed");
  };

  // Handle keyboard arrows and Enter.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (phase !== "player") return;

      // Don't interfere with typing in text fields.
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const currentKeybinds = loadKeybinds();
      const pressedKey = normalizeKey(event.key);
      const getNavigationDirection = (navigation) => {
        if (pressedKey === normalizeKey(navigation.left) || pressedKey === normalizeKey(navigation.up)) return -1;
        if (pressedKey === normalizeKey(navigation.right) || pressedKey === normalizeKey(navigation.down)) return 1;
        return null;
      };

      if (localPvP) {
        const p1Direction = getNavigationDirection(currentKeybinds.player1.navigation);
        const p2Direction = getNavigationDirection(currentKeybinds.player2.navigation);
        if (p1Direction !== null) {
          event.preventDefault(); changeFighter(p1Direction, "player1");
        } else if (p2Direction !== null) {
          event.preventDefault(); changeFighter(p2Direction, "player2");
        } else if (event.key === "Enter") {
          event.preventDefault();
          if (requiredFighters === 2 && selectedIndices.length < requiredFighters) {
            togglePvpFighter(selectedIndex, "player1");
          } else {
            confirmPvpSelection("player1");
          }
        } else if (event.key === " " || event.code === "Space") {
          event.preventDefault();
          if (requiredFighters === 2 && player2Indices.length < requiredFighters) {
            togglePvpFighter(player2SelectedIndex, "player2");
          } else {
            confirmPvpSelection("player2");
          }
        }
        return;
      }
      const p1Direction = getNavigationDirection(currentKeybinds.player1.navigation);
      if (p1Direction !== null) {
        event.preventDefault(); changeFighter(p1Direction);
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (requiredFighters === 2) togglePlayerFighter(selectedIndex);
        else confirmSelection();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [phase, selectedIndex, selectedIndices, player2SelectedIndex, player2Indices, unlockedIds, requiredFighters, localPvP, pvpConfirmed]);

  const togglePlayerFighter = (index) => {
    if (phase !== "player") return;

    const fighter = roster[index];

    // Story opponents are assigned by the level, not selected by the player.
    if (isStoryMode && storyOpponentIds.includes(fighter.id)) {
      return null;
    }

    if (!isUnlocked(fighter)) {
      navigate("/shop");
      return;
    }

    setSelectedIndex(index);

    setSelectedIndices((current) => {
      // Clicking a selected fighter removes them from the team.
      if (current.includes(index)) {
        return current.filter((selected) => selected !== index);
      }

      // Do not allow more fighters than the selected team size.
      if (current.length >= requiredFighters) {
        return current;
      }

      return [...current, index];
    });

    setPlayerAnimationKey((key) => key + 1);
  };

  const confirmSelection = () => {
    if (localPvP) { confirmPvpSelection("player1"); return; }
    if (phase !== "player") return;

    if (selectedIndices.length !== requiredFighters) return;
    if (showAttackRequirement(selectedIndices, "PLAYER 1")) return;

    if (!selectedIndices.every((index) => isUnlocked(roster[index]))) {
      navigate("/shop");
      return;
    }

    if (isStoryMode) {
      // The story level has already assigned its opponent.
      setPhase("ready");
      return;
    }

    setCpuIndices([]);
    setPhase("cpu");
  };

  useEffect(() => {
    if (phase !== "cpu" || isStoryMode || localPvP) return;

    const playerIds = selectedIndices.map((index) => roster[index].id);

    // CPU fighters cannot duplicate characters on the player's team.
    // The CPU can choose from the entire roster, including locked fighters.
    const eligibleOpponents = roster
      .map((fighter, index) => ({ fighter, index }))
      .filter(
        ({ fighter }) =>
          !playerIds.includes(fighter.id) &&
          (!fighter.isFestivalSecret || unlockedIds.includes(fighter.id)) &&
          (!fighter.isSecretUnlock || unlockedIds.includes(fighter.id)),
      );

    if (eligibleOpponents.length < cpuFighterCount) {
      setCpuIndices([]);
      setPhase("player");
      return;
    }

    let animationStep = 0;
    let finalTeam = [];

    const animation = setInterval(() => {
      const shuffled = [...eligibleOpponents].sort(() => Math.random() - 0.5);

      finalTeam = shuffled.slice(0, cpuFighterCount).map(({ index }) => index);

      setCpuIndices(finalTeam);
      setCpuAnimationKey((key) => key + 1);

      animationStep += 1;

      if (animationStep >= 6) {
        clearInterval(animation);
        setCpuIndices(finalTeam);
        setPhase("cpu-confirmed");
      }
    }, 350);

    return () => clearInterval(animation);
  }, [phase, selectedIndices, unlockedIds, requiredFighters, teamControl]);

  // Give the chosen character a clear three-second reveal before stage select.
  useEffect(() => {
    if (phase !== "cpu-confirmed" && phase !== "pvp-confirmed") {
      setCharacterChosenCountdown(null);
      return undefined;
    }

    setCharacterChosenCountdown(3);
    let remaining = 3;
    const countdown = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(countdown);
        setCharacterChosenCountdown(0);
        setPhase("ready");
      } else {
        setCharacterChosenCountdown(remaining);
      }
    }, 1000);

    return () => window.clearInterval(countdown);
  }, [phase]);

  const startBattle = (stageBackground = "arena") => {
    if (
      phase !== "ready" ||
      selectedIndices.length !== requiredFighters ||
      (localPvP ? player2Indices.length !== requiredFighters : cpuIndices.length !== cpuFighterCount)
    ) {
      return;
    }
    // Final safety check: never enter a match with an incomplete player loadout.
    if (showAttackRequirement(selectedIndices, "PLAYER 1")) return;
    if (localPvP && showAttackRequirement(player2Indices, "PLAYER 2")) return;

    const playerTeamIds = selectedIndices.map((index) => roster[index].id);
    const opponentTeamIds = (localPvP ? player2Indices : cpuIndices).map((index) => roster[index].id);

    navigate(
      isStoryOneVsTwo || teamSize === "2v2" ? "/team-battle" : "/battle",
      {
        state: {
          // Preserve every setting defined by the story level.
          ...levelConfig,

          // Pass the selected fighters to the battle.
          playerId: playerTeamIds[0],
          opponentId: opponentTeamIds[0],
          playerTeamIds,
          opponentTeamIds,

          // Keep the established match settings.
          teamSize,
          difficulty,
          teamControl,
          localPvP,
          playerCount: localPvP ? 2 : 1,
          stageBackground: isStoryMode ? undefined : stageBackground,
          gameMode: isStoryMode ? "story" : (levelConfig.gameMode ?? "quick"),
          // Keep the currently playing Story Mode soundtrack when battle opens.
          preserveMusicOnBattle: isStoryMode,
        },
      },
    );
  };

  if (phase === "ready" && !isStoryMode) {
    return (
      <main className="character-select-screen stage-select-screen">
        <header className="select-header">
          <button type="button" className="select-back-button" onClick={() => {
            setPhase("player");
            if (localPvP) setPvpConfirmed({ player1: false, player2: false });
          }}>
            ← BACK TO CHARACTER SELECT
          </button>
          <div className="select-match-info">
            <span>{teamSize} MATCH</span>
            <span>{localPvP ? "LOCAL PVP" : `AI: ${difficulty.toUpperCase()}`}</span>
          </div>
          <span className="stage-select-tab-label">STAGE SELECT</span>
        </header>
        <StageSelect localPvP={localPvP} onStart={startBattle} />
      </main>
    );
  }

  return (
    <main className="character-select-screen">
      {(phase === "cpu-confirmed" || phase === "pvp-confirmed") && characterChosenCountdown !== null && (
        <div className="character-chosen-countdown" role="status" aria-live="assertive">
          <div className="character-chosen-card">
            <span className="character-chosen-kicker">FIGHTERS LOCKED IN</span>
            <h2>{phase === "pvp-confirmed" ? "BOTH PLAYERS HAVE CHOSEN" : "OPPONENT SELECTED"}</h2>
            <div className="character-chosen-names">
              <span>P1 · {selectedFighters.map((fighter) => fighter.data.name).join(" + ")}</span>
              <span>{phase === "pvp-confirmed" ? "P2" : "CPU"} · {(phase === "pvp-confirmed" ? player2Fighters : cpuFighters).map((fighter) => fighter.data.name).join(" + ")}</span>
            </div>
            <strong className="character-chosen-number">{characterChosenCountdown || "GO!"}</strong>
            <p>PREPARING STAGE SELECTION</p>
            <div className="character-chosen-actions">
              {localPvP ? (
                <>
                  <button type="button" onClick={() => { setActiveSelectingPlayer("player1"); setPvpConfirmed({ player1: false, player2: true }); setPhase("player"); }}>P1 · CHANGE FIGHTER</button>
                  <button type="button" onClick={() => { setActiveSelectingPlayer("player2"); setPvpConfirmed({ player1: true, player2: false }); setPhase("player"); }}>P2 · CHANGE FIGHTER</button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => { setCpuIndices([]); setPhase("player"); }}>CHANGE MY FIGHTER</button>
                  <button type="button" onClick={() => { setCpuIndices([]); setPhase("cpu"); }}>REROLL CPU</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <header className="select-header">
        <button
          className="select-back-button"
          onClick={() => navigate("/")}
          disabled={phase === "cpu"}
        >
          ← MAIN MENU
        </button>

        <div className="select-match-info">
          <span>{teamSize} MATCH</span>
          <span>{localPvP ? "LOCAL PVP" : `AI: ${difficulty.toUpperCase()}`}</span>
        </div>

        <button
          className="select-back-button"
          onClick={() => navigate("/shop")}
        >
          ◈ CHARACTER SHOP
        </button>
      </header>

      <section className="select-heading">
        <p className="select-eyebrow">UNLOCK FIGHTERS · CHOOSE YOUR CHAMPION</p>

        <h1>
          {requiredFighters === 2 ? "SELECT YOUR TEAM" : "SELECT YOUR FIGHTER"}
        </h1>

        <p>
          {requiredFighters === 2
            ? "Choose two unlocked fighters to form your team."
            : "Choose an unlocked fighter. Earn coins in battle to expand your roster."}
        </p>
      </section>

      <section className={`versus-selection ${localPvP && teamSize === "2v2" ? "local-pvp-team-order" : ""}`}>
        <section className="roster-side player-side">
          <div className="roster-side-heading">
            <span className="player-label">P1</span>
            <div>
              <h2>PLAYER 1</h2>
              <p>
                {localPvP
                  ? pvpConfirmed.player1 ? "READY" : "ARROWS TO MOVE · ENTER TO CONFIRM"
                  : phase === "player" ? "SELECT YOUR FIGHTER" : "FIGHTER LOCKED"}
              </p>
            </div>
          </div>

          {localPvP && (
            <button type="button" className={`pvp-team-select ${activeSelectingPlayer === "player1" ? "is-active" : ""}`} onClick={() => setActiveSelectingPlayer("player1")}>
              P1 TEAM · CLICK TO SELECT
            </button>
          )}
          <div className={teamSize === "2v2" ? "roster-team-preview" : ""}>
            {selectedFighters.map((fighter) => (
              <FighterStats
                key={`player-${fighter.id}-${playerAnimationKey}`}
                fighter={fighter}
              />
            ))}
            {Array.from({ length: Math.max(0, requiredFighters - selectedFighters.length) }, (_, slot) => (
              <div className="fighter-unselected-placeholder" key={`player-empty-${slot}`}>
                <span className="unselected-question">?</span>
                <strong>FIGHTER NOT SELECTED</strong>
                <small>{requiredFighters > 1 ? `TEAM SLOT ${selectedFighters.length + slot + 1} · AWAITING PICK` : "CHOOSE A FIGHTER FROM THE ROSTER"}</small>
              </div>
            ))}
          </div>
          {phase === "player" && (
            <button
              type="button"
              className="customize-loadout-button"
              onClick={() => {
                const selected = activeSelectingPlayer === "player2"
                  ? roster[player2Indices[0] ?? player2SelectedIndex]
                  : roster[selectedIndices[0] ?? selectedIndex];
                navigate("/inventory", { state: {
                  activeTab: "attacks",
                  characterId: selected?.id,
                  returnTo: "/character-select",
                  selectionState: {
                    ...levelConfig,
                    resumePlayerIds: selectedIndices.map(index => roster[index].id),
                    resumePlayer2Ids: player2Indices.map(index => roster[index].id),
                    resumeSelectedId: roster[selectedIndex]?.id,
                    resumeActiveSelectingPlayer: activeSelectingPlayer,
                    resumePlayer2SelectedId: roster[player2SelectedIndex]?.id,
                  },
                }});
              }}
            >
              ⚔ CUSTOMIZE ATTACK LOADOUT
            </button>
          )}
        </section>

        <div className="versus-divider">VS</div>

        <section className="roster-side cpu-side">
          <div className="roster-side-heading">
            <span className="cpu-label">{localPvP ? "P2" : "CPU"}</span>
            <div>
              <h2>
                {localPvP ? "PLAYER 2" : isStoryMode
                  ? "STORY OPPONENT"
                  : teamControl === "cpu-assist"
                    ? "CPU TEAM"
                    : "CPU OPPONENT"}
              </h2>
              <p>
                {localPvP
                  ? pvpConfirmed.player2 ? "READY" : "WASD TO MOVE · SPACE TO CONFIRM"
                  : isStoryMode
                    ? "STORY OPPONENT ASSIGNED"
                    : phase === "player"
                      ? "WAITING FOR PLAYER"
                      : phase === "cpu"
                        ? "SELECTING TEAM..."
                        : teamControl === "cpu-assist"
                          ? "ALLY + OPPONENTS LOCKED"
                          : "OPPONENT LOCKED"}
              </p>
            </div>
          </div>

          {localPvP ? (
            <>
              <button type="button" className={`pvp-team-select ${activeSelectingPlayer === "player2" ? "is-active" : ""}`} onClick={() => setActiveSelectingPlayer("player2")}>
                P2 TEAM · CLICK TO SELECT
              </button>
              <div className={teamSize === "2v2" ? "roster-team-preview" : ""}>
                {player2Fighters.map((fighter) => (
                  <FighterStats key={`p2-${fighter.id}-${playerAnimationKey}`} fighter={fighter} />
                ))}
                {Array.from({ length: Math.max(0, requiredFighters - player2Fighters.length) }, (_, slot) => (
                  <div className="fighter-unselected-placeholder" key={`player2-empty-${slot}`}>
                    <span className="unselected-question">?</span>
                    <strong>FIGHTER NOT SELECTED</strong>
                    <small>{requiredFighters > 1 ? `TEAM SLOT ${player2Fighters.length + slot + 1} · AWAITING PICK` : "PLAYER 2 HAS NOT PICKED"}</small>
                  </div>
                ))}
              </div>
            </>
          ) : cpuFighters.length > 0 ? (
            <div className={teamSize === "2v2" ? "roster-team-preview" : ""}>
              {cpuFighters.map((fighter) => (
                <FighterStats
                  key={`cpu-${fighter.id}-${cpuAnimationKey}`}
                  fighter={fighter}
                />
              ))}
            </div>
          ) : (
            <div className={`cpu-placeholder ${teamSize === "2v2" ? "cpu-placeholder-team" : ""}`}>
              {Array.from({ length: requiredFighters }, (_, slot) => (
                <div className="cpu-unidentified-slot" key={`cpu-empty-${slot}`}>
                  <span>?</span>
                  <strong>OPPONENT UNKNOWN</strong>
                  {teamSize === "2v2" && <small>CPU TEAM SLOT {slot + 1}</small>}
                </div>
              ))}
              <p>The CPU is waiting for your selection.</p>
            </div>
          )}
        </section>
      </section>

      {localPvP && phase === "player" ? (
        <div className="pvp-confirm-row">
          <button className="confirm-fighter-button" onClick={() => confirmPvpSelection("player1")} disabled={pvpConfirmed.player1 || selectedIndices.length !== requiredFighters}>
            {pvpConfirmed.player1 ? "P1 READY ✓" : "P1 CONFIRM"} <span>▶</span>
          </button>
          <button className="confirm-fighter-button p2-confirm-button" onClick={() => confirmPvpSelection("player2")} disabled={pvpConfirmed.player2 || player2Indices.length !== requiredFighters}>
            {pvpConfirmed.player2 ? "P2 READY ✓" : "P2 CONFIRM"} <span>▶</span>
          </button>
        </div>
      ) : phase === "player" ? (
        <button className="confirm-fighter-button" onClick={confirmSelection}>
          {requiredFighters === 2 ? "CONFIRM TEAM" : "CONFIRM FIGHTER"}{" "}
          <span>▶</span>
        </button>
      ) : phase === "ready" && !isStoryMode ? (
        <StageSelect localPvP={localPvP} onStart={startBattle} />
      ) : (
        <button
          className="confirm-fighter-button"
          onClick={startBattle}
          disabled={
            phase !== "ready" ||
            selectedIndices.length !== requiredFighters ||
            (localPvP ? player2Indices.length !== requiredFighters : cpuIndices.length !== cpuFighterCount)
          }
        >
          {phase === "cpu" ? "CPU SELECTING..." : "FIGHT! ▶"}
        </button>
      )}

      {attackGateNotice && (
        <div className={`attack-gate-backdrop ${attackGateClosing ? "is-closing" : ""}`} role="presentation" onClick={dismissAttackGate}>
          <section className={`attack-gate-popup ${attackGateClosing ? "is-closing" : ""}`} role="alertdialog" aria-modal="true" aria-labelledby="attack-gate-title" onClick={(event) => event.stopPropagation()}>
            <div className="attack-gate-emblem" aria-hidden="true">⚔</div>
            <p className="attack-gate-eyebrow">ARENA ENTRY DENIED</p>
            <h2 id="attack-gate-title">{attackGateNotice.title}</h2>
            <p>{attackGateNotice.message}</p>
            <strong className="attack-gate-requirement">3 EQUIPPED ATTACKS REQUIRED</strong>
            <button type="button" onClick={dismissAttackGate}>GOT IT · FIX LOADOUT</button>
          </section>
        </div>
      )}

      <section className="roster-section">
        <div className="roster-title-row">
          <h2>FIGHTER ROSTER</h2>
          <span>
            {visibleRoster.filter(({ fighter }) => isUnlocked(fighter)).length}{" "}
            / {visibleRoster.length} UNLOCKED
          </span>
        </div>

        <div className="character-roster-grid">
          {visibleRoster.map(({ fighter, index }) => {
            if (isStoryMode && fighter.id === storyOpponentId) {
              return null;
            }
            const isPlayerSelected = selectedIndices.includes(index);
            const isP2Selected = player2Indices.includes(index);
            const isP1KeyboardHighlighted = selectedIndex === index;
            const isP2KeyboardHighlighted = localPvP && player2SelectedIndex === index;
            const isKeyboardHighlighted =
              isP1KeyboardHighlighted || isP2KeyboardHighlighted;
            const isCpuSelected = cpuIndices.includes(index);
            const fighterUnlocked = isUnlocked(fighter);

            return (
              <button
                key={fighter.id}
                type="button"
                className={[
                  "roster-tile",
                  isKeyboardHighlighted && phase === "player"
                    ? "keyboard-highlighted"
                    : "",
                  fighter.color,
                  isPlayerSelected ? "p1-selected" : "",
                  isP2Selected ? "p2-selected" : "",
                  isCpuSelected ? "cpu-selected" : "",
                  !fighterUnlocked ? "fighter-unavailable" : "",
                  phase !== "player" ? "roster-locked" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => localPvP
                  ? togglePvpFighter(index, activeSelectingPlayer)
                  : togglePlayerFighter(index)}
                disabled={phase !== "player" || (localPvP && pvpConfirmed[activeSelectingPlayer])}
                aria-pressed={isPlayerSelected || isP2Selected}
                aria-label={
                  fighterUnlocked
                    ? `Select ${fighter.data.name}`
                    : `${fighter.data.name} is locked. Open the shop to unlock.`
                }
              >
                {(isPlayerSelected || (isP1KeyboardHighlighted && phase === "player")) && (
                  <span className="roster-cursor p1-cursor">P1 ▼</span>
                )}
                {localPvP && (isP2Selected || (isP2KeyboardHighlighted && phase === "player")) && (
                  <span className="roster-cursor p2-cursor">P2 ▼</span>
                )}

                <span className="roster-portrait">
                  <img
                    src={getCharacterImage(fighter.id, fighter.image)}
                    alt={fighter.data.name}
                  />

                  {!fighterUnlocked && (
                    <span className="fighter-lock-overlay">
                      <span className="fighter-lock-icon">🔒</span>
                      <strong>LOCKED</strong>
                      <small>VISIT SHOP</small>
                    </span>
                  )}
                </span>

                <span className="roster-tile-info">
                  <strong>{fighter.data.name}</strong>
                  <span className="roster-tile-description">
                    {fighterUnlocked ? fighter.description : "UNLOCK IN SHOP"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="roster-controls">
          <button
            className="roster-nav-button"
            onClick={() => changeFighter(-1)}
            disabled={phase !== "player"}
          >
            ◀ PREVIOUS
          </button>

          <p>
            {localPvP
              ? "P1: ARROWS + ENTER · P2: WASD + SPACE"
              : phase === "player"
                ? requiredFighters === 2
                  ? "SELECT TWO UNLOCKED FIGHTERS FROM THE ROSTER"
                  : "SELECT AN UNLOCKED FIGHTER OR USE THE ARROWS"
                : phase === "cpu"
                  ? "CPU IS SELECTING..."
                  : "BOTH FIGHTERS ARE READY"}
          </p>

          <button
            className="roster-nav-button"
            onClick={() => changeFighter(1)}
            disabled={
              phase !== "player" || selectedIndices.length !== requiredFighters
            }
          >
            NEXT ▶
          </button>
        </div>
      </section>

      <footer className="select-footer">
        <p>
          P1:{" "}
          <strong>
            {selectedFighters
              .map((fighter) => fighter.data.name.toUpperCase())
              .join(" + ") || "NONE SELECTED"}
          </strong>
          {" VS "}
          {localPvP ? "P2: " : "CPU: "}
          <strong>
            {(localPvP ? player2Fighters : cpuFighters)
              .map((fighter) => fighter.data.name.toUpperCase())
              .join(" + ") || "???"}
          </strong>
        </p>
      </footer>
    </main>
  );
}

export default CharacterSelection;
