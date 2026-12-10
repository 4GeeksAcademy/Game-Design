import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { roster } from "./Main Page/CharacterSelection.jsx";
import { getCharacterImage } from "./SkinManager.js";
import { getEquippedAttacks, getAttackDisplayName } from "./AttackLoadouts.js";
import TeamAttackOptions from "./TeamAttackOptions.jsx";
import AttackOptions from "./AttackOptions.jsx";
import LocalPvPFighterPanel from "./LocalPvPFighterPanel.jsx";
import BattleResultScreen from "./BattleResultScreen.jsx";
import KnockoutOverlay from "./KnockoutOverlay.jsx";
import RoundIntroOverlay from "./RoundIntroOverlay.jsx";
import BattlePauseMenu from "./BattlePauseMenu.jsx";
import ComboPopup, { ComboBreakPopup } from "./ComboPopup.jsx";
import PoisonHUD from "./PoisonHUD.jsx";
import { getDamageThreat, getSpeedThreat } from "./AttackThreat.js";
import { aiChooseStunTargets } from "./AI.js";
import {
  attackCharacter,
  evadeAttack,
  applyHeal,
  consumeAttack,
  canUseAttack,
} from "./Health.js";
import {
  getModifiedAttackStat,
  getModifiedCharacterStat,
  tickSelfModifiers,
} from "./Modifiers.js";
import { regenerateMana, recoverCooldown, resetAttacks } from "./Turns.js";
import { loadKeybinds, normalizeKey } from "./Main Page/keybinds.js";
import { recordFestivalEvent } from "./Main Page/Festival/FestivalChallenges.js";
import { recordDailyObjectiveEvent } from "./Main Page/Festival/FestivalDailyObjectives.js";
import FestivalChallengePopup from "./Main Page/Festival/FestivalChallengePopup.jsx";
import "./LocalPvPBattle.css";

const TURN_SECONDS = 30;
const DEFENSE_SECONDS = 10;

function createFighter(id, applyLoadout = true) {
  const selected = roster.find((entry) => entry.id === id);
  if (!selected?.data) return null;
  const data = selected.data;
  return {
    ...data,
    id: selected.id,
    image: getCharacterImage(selected.id, selected.image ?? data.image),
    health: data.health,
    maximumHealth: data.maximumHealth ?? data.health,
    mana: data.mana,
    maximumMana: data.maximumMana ?? data.mana,
    defense: typeof data.defense === "object" && data.defense
      ? { ...data.defense }
      : data.defense,
    activeModifiers: (data.activeModifiers ?? []).map((item) => ({ ...item })),
    attacks: (applyLoadout ? getEquippedAttacks(selected.id, data.attacks ?? [], data.slot) : (data.attacks ?? [])).map((attack) => ({ ...attack, name: getAttackDisplayName(attack) })).map((attack) => ({
      ...attack,
      remainingUses: Number.isInteger(attack.uses)
        ? (attack.remainingUses ?? attack.uses)
        : attack.remainingUses,
      cooldownRemaining: attack.cooldownRemaining ?? 0,
      cooldownStartedThisRound: false,
      state:
        (attack.remainingUses ?? attack.uses ?? 1) > 0 &&
        (attack.cooldownRemaining ?? 0) <= 0 &&
        (attack.stunned?.remainingRounds ?? 0) <= 0,
      buff: attack.buff ? { ...attack.buff } : attack.buff,
      debuff: attack.debuff ? { ...attack.debuff } : attack.debuff,
      heal: attack.heal ? {
        ...attack.heal,
        buff: attack.heal.buff ? { ...attack.heal.buff } : attack.heal.buff,
      } : attack.heal,
      activeEffects: (attack.activeEffects ?? []).map((effect) => ({
        ...effect,
        effects: { ...effect.effects },
      })),
    })),
    turnFinished: false,
    blocked: false,
  };
}

function cloneFighter(fighter) {
  return {
    ...fighter,
    defense: typeof fighter.defense === "object" && fighter.defense
      ? { ...fighter.defense }
      : fighter.defense,
    activeModifiers: (fighter.activeModifiers ?? []).map((item) => ({ ...item })),
    attacks: (fighter.attacks ?? []).map((attack) => ({
      ...attack,
      buff: attack.buff ? { ...attack.buff } : attack.buff,
      debuff: attack.debuff ? { ...attack.debuff } : attack.debuff,
      heal: attack.heal ? {
        ...attack.heal,
        buff: attack.heal.buff ? { ...attack.heal.buff } : attack.heal.buff,
      } : attack.heal,
      stunned: attack.stunned ? { ...attack.stunned } : attack.stunned,
      activeEffects: (attack.activeEffects ?? []).map((effect) => ({
        ...effect,
        effects: { ...effect.effects },
      })),
    })),
  };
}

export default function LocalPvPBattle() {
  const location = useLocation();
  const navigate = useNavigate();
  const config = location.state ?? {};
  const playerIds = config.playerTeamIds?.length
    ? config.playerTeamIds
    : [config.playerId].filter(Boolean);
  const opponentIds = config.opponentTeamIds?.length
    ? config.opponentTeamIds
    : [config.opponentId].filter(Boolean);
  const isTeamMatch = playerIds.length === 2 && opponentIds.length === 2;
  const [teams, setTeams] = useState(() => ({
    player: playerIds.map((id) => createFighter(id, true)),
    opponent: opponentIds.map((id) => createFighter(id, true)),
  }));
  const [activeSide, setActiveSide] = useState("player");
  const [phase, setPhase] = useState(isTeamMatch ? "selecting-targets" : "fighting");
  const [round, setRound] = useState(1);
  const [turnTime, setTurnTime] = useState(TURN_SECONDS);
  const [defenseTime, setDefenseTime] = useState(DEFENSE_SECONDS);
  const [pendingAttack, setPendingAttack] = useState(null);
  const [knockout, setKnockout] = useState(null);
  const [comboState, setComboState] = useState(null);
  const [comboBreakState, setComboBreakState] = useState(null);
  const [damageDealt, setDamageDealt] = useState(0);
  const [attacksUsed, setAttacksUsed] = useState(0);
  const [combatDefense, setCombatDefense] = useState(0);
  const knockoutTimerRef = useRef(null);
  const comboStreakRef = useRef({ player: 0, opponent: 0 });
  const [attackPhaseComplete, setAttackPhaseComplete] = useState(false);
  const [combatLog, setCombatLog] = useState(["ROUND 1 — PLAYER 1'S TURN"]);
  const [targetIds, setTargetIds] = useState({});
  const [roundTargets, setRoundTargets] = useState({});
  const [turnTransition, setTurnTransition] = useState(null);
  const turnTransitionTimerRef = useRef(null);
  const [healTargetIds, setHealTargetIds] = useState({});
  const [showRoundIntro, setShowRoundIntro] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const resolvedRef = useRef(false);
  const turnTimeRef = useRef(TURN_SECONDS);
  const defenseTimeRef = useRef(DEFENSE_SECONDS);

  const activeTeam = teams[activeSide];
  const defendingSide = activeSide === "player" ? "opponent" : "player";
  const opposingTeam = teams[defendingSide];
  const defendingLiving = opposingTeam.filter((fighter) => fighter && fighter.health > 0);
  const isFinal = phase === "victory" || phase === "defeat";
  const resultWon = phase === "victory";
  const resultWinner = resultWon ? teams.player.filter((fighter) => fighter?.health > 0) : teams.opponent.filter((fighter) => fighter?.health > 0);
  const resultDefeated = resultWon ? teams.opponent : teams.player;

  const addLog = (message) => {
    setCombatLog((current) => [...current.slice(-7), message]);
  };

  useEffect(() => {
    if (showRoundIntro) {
      const timer = window.setTimeout(() => setShowRoundIntro(false), 1500);
      return () => window.clearTimeout(timer);
    }
  }, [showRoundIntro]);

  useEffect(() => {
    if (!playerIds.length || !opponentIds.length ||
        teams.player.some((fighter) => !fighter) ||
        teams.opponent.some((fighter) => !fighter)) {
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    if (phase !== "fighting" || attackPhaseComplete || isFinal || isPaused || showRoundIntro) return;
    const timer = window.setInterval(() => {
      const remaining = turnTimeRef.current - 1;
      turnTimeRef.current = remaining;
      setTurnTime(Math.max(0, remaining));
      if (remaining <= 0) {
        window.clearInterval(timer);
        endTeamTurn();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, activeSide, attackPhaseComplete, round, isPaused, showRoundIntro]);

  useEffect(() => {
    if (phase !== "defending" || !pendingAttack || isPaused) return;
    setDefenseTime(defenseTimeRef.current);
    const timer = window.setInterval(() => {
      const remaining = defenseTimeRef.current - 1;
      defenseTimeRef.current = remaining;
      setDefenseTime(Math.max(0, remaining));
      if (remaining <= 0) {
        window.clearInterval(timer);
        resolveAttack("take-damage");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, pendingAttack, isPaused]);

  useEffect(() => {
    const handleKeys = (event) => {
      if (event.repeat || isFinal) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) return;
      const key = normalizeKey(event.key);
      if (key === "escape") { event.preventDefault(); setIsPaused((value) => !value); return; }
      if (isPaused) return;
      const binds = loadKeybinds();
      if (phase === "defending" && pendingAttack) {
        const defenderIndex = teams[defendingSide].findIndex(
          (fighter) => fighter?.id === pendingAttack.targetId,
        );
        const playerKey = defendingSide === "player"
          ? (defenderIndex === 1 ? "player2" : "player1")
          : "player2";
        const defenseBinds = binds[playerKey];
        const defendingFighter = teams[defendingSide].find(
          (fighter) => fighter?.id === pendingAttack.targetId,
        );
        if (key === normalizeKey(defenseBinds.defend)) {
          if ((!defendingFighter || getModifiedCharacterStat(defendingFighter, "cooldown") <= 0)) return;
          event.preventDefault();
          resolveAttack("defend");
        } else if (key === normalizeKey(defenseBinds.evade)) {
          event.preventDefault();
          resolveAttack("evade");
        } else if (key === normalizeKey(defenseBinds.takeDamage)) {
          event.preventDefault();
          resolveAttack("take-damage");
        }
        return;
      }
      if (phase !== "fighting" || attackPhaseComplete) return;
      if (!isTeamMatch) {
        const playerKey = activeSide === "player" ? "player1" : "player2";
        if (key === normalizeKey(binds[playerKey].finishTurn)) {
          event.preventDefault();
          const fighter = activeTeam.find((member) => member && member.health > 0);
          if (fighter) finishFighterTurn(fighter.id);
        }
        return;
      }
      const playerKey = activeSide === "player" ? "player1" : "player2";
      const playerBinds = binds[playerKey];
      const finishKey = normalizeKey(playerBinds.finishTurn);
      if (key === finishKey) {
        event.preventDefault();
        const nextFighter = activeTeam.find(
          (fighter) => fighter && fighter.health > 0 && !fighter.turnFinished,
        );
        if (nextFighter) finishFighterTurn(nextFighter.id);
        return;
      }
      const attackIndex = playerBinds.attacks.findIndex(
        (boundKey) => normalizeKey(boundKey) === key,
      );
      if (attackIndex >= 0) {
        const nextFighter = activeTeam.find(
          (fighter) => fighter && fighter.health > 0 && !fighter.turnFinished,
        );
        if (nextFighter) {
          event.preventDefault();
          startAttack(nextFighter.id, attackIndex);
        }
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, [phase, pendingAttack, teams, activeSide, activeTeam, defendingSide, isFinal, isPaused, attackPhaseComplete]);

  useEffect(() => {
    if (phase !== "fighting" || attackPhaseComplete) return;
    const living = teams[activeSide].filter((fighter) => fighter?.health > 0);
    if (living.length && living.every((fighter) => fighter.turnFinished)) {
      endTeamTurn();
    }
  }, [teams, phase, activeSide, attackPhaseComplete]);

  useEffect(() => {
    if (isFinal) {
      recordFestivalEvent("battle", 1);
      recordDailyObjectiveEvent("battle", 1);
      if (phase === "victory") {
        recordFestivalEvent("victory", 1);
        recordDailyObjectiveEvent("victory", 1);
      }
    }
  }, [phase]);

  const finishFighterTurn = (fighterId) => {
    if (phase !== "fighting" || attackPhaseComplete) return;
    const updated = activeTeam.map((fighter) =>
      fighter?.id === fighterId ? { ...fighter, turnFinished: true } : fighter,
    );
    setTeams((current) => ({ ...current, [activeSide]: updated }));
    if (updated.filter((fighter) => fighter?.health > 0).every((fighter) => fighter.turnFinished)) {
      endTeamTurn(false);
    }
  };

  const advanceTeamTurn = () => {
    const nextSide = activeSide === "player" ? "opponent" : "player";
    if (nextSide === "player") {
      setTeams((current) => {
        const next = { player: current.player.map(cloneFighter), opponent: current.opponent.map(cloneFighter) };
        [...next.player, ...next.opponent].forEach((fighter) => {
          if (!fighter || fighter.health <= 0) return;
          regenerateMana(fighter);
          recoverCooldown(fighter);
          tickSelfModifiers(fighter);
          fighter.turnFinished = false;
        });
        next.player = next.player.map((fighter) => fighter ? {
          ...fighter,
          attacks: resetAttacks(fighter.attacks, [...next.player, ...next.opponent]),
        } : fighter);
        next.opponent = next.opponent.map((fighter) => fighter ? {
          ...fighter,
          attacks: resetAttacks(fighter.attacks, [...next.player, ...next.opponent]),
        } : fighter);
        return next;
      });
      setRound((value) => value + 1);
      setShowRoundIntro(true);
    }
    setActiveSide(nextSide);
    resolvedRef.current = false;
    setPendingAttack(null);
    setAttackPhaseComplete(false);
    setRoundTargets({});
    if (nextSide === "player" && isTeamMatch) setPhase("selecting-targets");
    else setPhase("fighting");
    turnTimeRef.current = TURN_SECONDS;
    setTurnTime(TURN_SECONDS);
  };

  const endTeamTurn = () => {
    if (phase !== "fighting" || attackPhaseComplete || isFinal) return;
    const completedCombo = comboStreakRef.current[activeSide] ?? 0;
    if (completedCombo >= 3) setComboBreakState({ count: completedCombo, id: Date.now() });
    comboStreakRef.current[activeSide] = 0;
    setComboState(null);
    setTeams((current) => ({
      ...current,
      [activeSide]: current[activeSide].map((fighter) =>
        fighter && fighter.health > 0 ? { ...fighter, turnFinished: true } : fighter,
      ),
    }));
    setAttackPhaseComplete(true);
    setTurnTransition(activeSide);
    if (turnTransitionTimerRef.current) window.clearTimeout(turnTransitionTimerRef.current);
    turnTransitionTimerRef.current = window.setTimeout(() => {
      setTurnTransition(null);
      advanceTeamTurn();
      turnTransitionTimerRef.current = null;
    }, 560);
  };

  const chooseTarget = (fighterId, targetId) => {
    setTargetIds((current) => ({ ...current, [fighterId]: targetId }));
  };

  const selectRoundTarget = (fighterId, opponentId) => {
    const player = teams.player.find((fighter) => fighter?.id === fighterId && fighter.health > 0);
    const opponent = teams.opponent.find((fighter) => fighter?.id === opponentId && fighter.health > 0);
    if (!player || !opponent) return;
    const alreadyAssigned = Object.entries(roundTargets).some(
      ([assignedPlayer, assignedOpponent]) => assignedPlayer !== fighterId && assignedOpponent === opponentId,
    );
    if (alreadyAssigned) return;
    setRoundTargets((current) => {
      if (current[fighterId] === opponentId) {
        const next = { ...current };
        delete next[fighterId];
        return next;
      }
      return { ...current, [fighterId]: opponentId };
    });
  };

  const confirmRoundTargets = () => {
    const livingPlayers = teams.player.filter((fighter) => fighter?.health > 0);
    const livingOpponents = teams.opponent.filter((fighter) => fighter?.health > 0);
    if (!livingPlayers.length || !livingOpponents.length) return;
    const assignedTargets = new Set(Object.values(roundTargets));
    const requiredAssignments = Math.min(livingPlayers.length, livingOpponents.length);
    if ([...assignedTargets].filter((id) => livingOpponents.some((opponent) => opponent.id === id)).length < requiredAssignments) return;
    setTargetIds(roundTargets);
    setPhase("fighting");
    turnTimeRef.current = TURN_SECONDS;
    setTurnTime(TURN_SECONDS);
  };

  const startAttack = (fighterId, attackIndex, selectedAttackIds = []) => {
    if (phase !== "fighting" || attackPhaseComplete) return;
    const attacker = teams[activeSide].find((fighter) => fighter?.id === fighterId);
    const attack = attacker?.attacks?.[attackIndex];
    if (!attacker || attacker.health <= 0 || attacker.turnFinished ||
        !attack || !canUseAttack(attack)) return;
    const attacksUsedThisRound = attacker.attacks.filter(
      (move) => move.state === false,
    ).length;
    if (round === 1 && attacksUsedThisRound >= 4) {
      addLog(`${attacker.name} has reached the 4-attack opening limit.`);
      return;
    }
    const cost = getModifiedAttackStat(attack, attacker, "cost");
    if (attacker.mana < cost) {
      addLog(`${attacker.name} does not have enough mana.`);
      return;
    }
    const modifiedDamage = getModifiedAttackStat(attack, attacker, "damage");
    if (attack.heal && modifiedDamage <= 0) {
      if (activeTeam.length === 1 && attack.heal.target !== "self") {
        addLog("This fighter has no teammate to receive that healing effect.");
        return;
      }
      setTeams((current) => {
        const next = {
          player: current.player.map(cloneFighter),
          opponent: current.opponent.map(cloneFighter),
        };
        const caster = next[activeSide].find((fighter) => fighter.id === fighterId);
        const otherLivingAlly = next[activeSide].find(
          (member) => member.id === healTargetIds[fighterId] && member.health > 0,
        ) ?? next[activeSide].find(
          (member) => member.id !== fighterId && member.health > 0,
        );
        const recipients = attack.heal.target === "all"
          ? next[activeSide].filter((fighter) => fighter.health > 0)
          : attack.heal.target === "selected"
            ? [otherLivingAlly].filter(Boolean)
            : [caster];
        if (!recipients.length) return current;
        caster.mana -= cost;
        recipients.forEach((recipient) => applyHeal(attack, recipient));
        consumeAttack(caster.attacks[attackIndex]);
        return next;
      });
      recordFestivalEvent("attack", 1);
      addLog(`${attacker.name} used ${attack.name}.`);
      return;
    }
    const selectedTarget = defendingLiving.some(
      (fighter) => fighter.id === targetIds[fighterId],
    ) ? targetIds[fighterId] : defendingLiving[0]?.id;
    const targetId = selectedTarget;
    const target = opposingTeam.find((fighter) => fighter?.id === targetId && fighter.health > 0);
    if (!target) {
      addLog("Choose a living opponent first.");
      return;
    }
    const incoming = {
      attackerId: fighterId,
      targetId,
      attackIndex,
      attackName: attack.name,
      attackImage: attack.image,
      damage: getModifiedAttackStat(attack, attacker, "damage"),
      speed: getModifiedAttackStat(attack, attacker, "speed"),
      cost,
      hasHeal: Boolean(attack.heal),
      selectedAttackIds,
    };
    resolvedRef.current = false;
    defenseTimeRef.current = DEFENSE_SECONDS;
    setDefenseTime(DEFENSE_SECONDS);
    setPendingAttack(incoming);
    setPhase("defending");
    addLog(`${attacker.name} used ${attack.name}. ${target.name}, defend!`);
  };

  const resolveAttack = (choice) => {
    if (phase !== "defending" || !pendingAttack || resolvedRef.current) return;
    resolvedRef.current = true;
    const attackerSide = activeSide;
    const defenderSide = attackerSide === "player" ? "opponent" : "player";
    const next = {
      player: teams.player.map(cloneFighter),
      opponent: teams.opponent.map(cloneFighter),
    };
    const attacker = next[attackerSide].find((fighter) => fighter.id === pendingAttack.attackerId);
    const defender = next[defenderSide].find((fighter) => fighter.id === pendingAttack.targetId);
    const attack = attacker?.attacks?.[pendingAttack.attackIndex];
    if (!attacker || !defender || !attack || !canUseAttack(attack) ||
        (choice === "defend" && getModifiedCharacterStat(defender, "cooldown") <= 0)) {
      setPendingAttack(null);
      setPhase("fighting");
      resolvedRef.current = false;
      return;
    }
    const allFighters = [...next.player, ...next.opponent];
    const selectedAttackIds = pendingAttack.selectedAttackIds?.length
      ? pendingAttack.selectedAttackIds
      : aiChooseStunTargets(defender, attack.stun);
    const stunOptions = { fighters: allFighters, selectedAttackIds };
    let result;
    if (choice === "defend") {
      const defense = getModifiedCharacterStat(defender, "defense");
      result = attackCharacter(attack, attacker, defender, defense, {
        blocked: true,
        ...stunOptions,
      });
      defender.cooldown = Math.max(0, (Number(defender.cooldown) || 0) - 1);
    } else if (choice === "evade") {
      result = evadeAttack(attack, attacker, defender, stunOptions);
    } else {
      result = attackCharacter(attack, attacker, defender, 0, {
        blocked: false,
        ...stunOptions,
      });
    }
    if (result) {
      if (attack.heal) {
        const livingAllies = next[attackerSide].filter(
          (fighter) => fighter.health > 0 && fighter.id !== attacker.id,
        );
        const selectedAlly = livingAllies.find(
          (fighter) => fighter.id === healTargetIds[attacker.id],
        ) ?? livingAllies[0];
        const recipients = attack.heal.target === "all"
          ? next[attackerSide].filter((fighter) => fighter.health > 0)
          : attack.heal.target === "selected"
            ? [selectedAlly].filter(Boolean)
            : [attacker];
        recipients.forEach((recipient) => applyHeal(attack, recipient));
      }
      setTeams(next);
      const damage = Math.max(0, result.damageReceived ?? 0);
      if (attackerSide === "player") {
        setAttacksUsed((value) => value + 1);
        if (damage > 0) setDamageDealt((value) => value + damage);
      }
      if (defenderSide === "player" && choice === "defend") {
        const incomingDamage = getModifiedAttackStat(attack, attacker, "damage");
        setCombatDefense((value) => value + Math.max(0, incomingDamage - damage));
      }
      if (damage > 0) {
        const nextCombo = (comboStreakRef.current[attackerSide] ?? 0) + 1;
        comboStreakRef.current[attackerSide] = nextCombo;
        setComboState({ count: nextCombo, stage: Math.min(10, nextCombo) });
      }
      if (damage > 0 && attackerSide === "player") {
        recordFestivalEvent("damage", damage);
        recordDailyObjectiveEvent("damage", damage);
      }
      recordFestivalEvent("attack", 1);
      addLog(choice === "defend"
        ? `${defender.name} blocked ${attack.name}.`
        : choice === "evade"
          ? `${defender.name} ${result.evaded ? "evaded" : "failed to evade"} ${attack.name}.`
          : `${attack.name} dealt ${damage} damage.`);
      if (defender.health <= 0) addLog(`${defender.name} is K.O.!`);
    }
    const playerAlive = next.player.some((fighter) => fighter?.health > 0);
    const opponentAlive = next.opponent.some((fighter) => fighter?.health > 0);
    if (defender.health <= 0) {
      setKnockout({ ...defender, defeatedTeam: defenderSide });
      if (knockoutTimerRef.current) window.clearTimeout(knockoutTimerRef.current);
      knockoutTimerRef.current = window.setTimeout(() => {
        setKnockout(null);
        if (!playerAlive || !opponentAlive) setPhase(playerAlive ? "victory" : "defeat");
        else { setPhase("fighting"); resolvedRef.current = false; }
        knockoutTimerRef.current = null;
      }, 1250);
      setPendingAttack(null);
      return;
    }
    if (!playerAlive || !opponentAlive) {
      setPendingAttack(null);
      setPhase(playerAlive ? "victory" : "defeat");
      return;
    }
    setPendingAttack(null);
    resolvedRef.current = false;
    setPhase("fighting");
  };

  const resetMatch = () => {
    setTeams({
      player: playerIds.map(createFighter),
      opponent: opponentIds.map(createFighter),
    });
    setActiveSide("player");
    setRoundTargets({});
    setTargetIds({});
    setTurnTransition(null);
    setPhase(isTeamMatch ? "selecting-targets" : "fighting");
    setRound(1);
    turnTimeRef.current = TURN_SECONDS;
    setTurnTime(TURN_SECONDS);
    setPendingAttack(null);
    setKnockout(null);
    setComboState(null);
    setComboBreakState(null);
    comboStreakRef.current = { player: 0, opponent: 0 };
    setDamageDealt(0);
    setAttacksUsed(0);
    setCombatDefense(0);
    if (knockoutTimerRef.current) window.clearTimeout(knockoutTimerRef.current);
    knockoutTimerRef.current = null;
    resolvedRef.current = false;
    setAttackPhaseComplete(false);
    if (turnTransitionTimerRef.current) window.clearTimeout(turnTransitionTimerRef.current);
    turnTransitionTimerRef.current = null;
    setIsPaused(false);
    defenseTimeRef.current = DEFENSE_SECONDS;
    setDefenseTime(DEFENSE_SECONDS);
    setCombatLog(["ROUND 1 — PLAYER 1'S TURN"]);
    setShowRoundIntro(true);
  };

  if (phase === "error") {
    return <main className="local-pvp-screen"><h1>LOCAL MATCH COULD NOT START</h1><p>Return to character selection and choose fighters for both players.</p><button onClick={() => navigate("/character-select")}>BACK TO SELECTION</button></main>;
  }

  if (isFinal) {
    return (
      <BattleResultScreen
        won={resultWon}
        defeated={resultDefeated}
        winner={resultWinner}
        damageDealt={damageDealt}
        combatDefense={combatDefense}
        attacksUsed={attacksUsed}
        difficulty="Easy"
        comboMultiplier={1}
        onRematch={resetMatch}
        onMainMenu={() => navigate("/")}
      />
    );
  }


  if (!isTeamMatch) {
    const playerOne = teams.player[0];
    const playerTwo = teams.opponent[0];
    const activeFighter = activeSide === "player" ? playerOne : playerTwo;
    const targetFighter = activeSide === "player" ? playerTwo : playerOne;
    const activePlayerKey = activeSide === "player" ? "player1" : "player2";
    const playerOneActive = activeSide === "player" && phase === "fighting";
    const playerTwoActive = activeSide === "opponent" && phase === "fighting";
    const noOp = () => {};
    const renderPlayerPane = (owner, rival, playerKey, isActive, sideClass) => (
      <section className={"local-pvp-player-screen " + sideClass + " " + (isActive ? "turn-active" : "turn-waiting") + " " + (owner?.turnFinished ? "fighter-turn-finished" : "") + " " + (turnTransition === (playerKey === "player1" ? "player" : "opponent") ? "turn-transition-out" : "")}>
        <header className="local-pvp-player-heading">
          <span>{playerKey === "player1" ? "PLAYER 1" : "PLAYER 2"}</span>
          <strong>{isActive ? "YOUR TURN" : "WAITING"}</strong>
          <b className={"local-pvp-turn-clock " + (turnTime <= 5 && isActive ? "timer-danger" : "")}>{isActive ? turnTime + "s" : ""}</b>
          <button className="local-pvp-finish-rect" disabled={!isActive || owner?.turnFinished || phase !== "fighting" || isPaused} onClick={() => owner && finishFighterTurn(owner.id)}>FINISH TURN →</button>
        </header>
        <div className="local-pvp-screen-fighters">
          <LocalPvPFighterPanel fighter={rival} side="opponent" />
          <LocalPvPFighterPanel
            fighter={owner}
            side="player"
            incomingAttack={pendingAttack?.targetId === owner?.id ? pendingAttack : null}
            defenseTime={defenseTime}
            onResolve={resolveAttack}
          />
        </div>
        <div className="local-pvp-existing-attacks">
          {owner && rival && (
            <AttackOptions
              character={owner}
              opponent={rival}
              setCharacter={noOp}
              setOpponent={noOp}
              setDamageDealt={noOp}
              setAttacksUsed={noOp}
              currentTurn="player"
              showCombatMessage={noOp}
              openingTurnActive={round === 1}
              localPvP
              playerKey={playerKey}
              canAttack={isActive && phase === "fighting" && !pendingAttack && !owner.turnFinished && !isPaused}
              onPvPAttack={(index, selectedIds) => startAttack(owner.id, index, selectedIds)}
            />
          )}
        </div>
      </section>
    );

    return (
      <main className="local-pvp-screen local-pvp-1v1">
        <FestivalChallengePopup />
      <ComboPopup combo={comboState} />
      <ComboBreakPopup combo={comboBreakState ? { ...comboBreakState, onDismiss: () => setComboBreakState(null) } : null} />
        <header className="local-pvp-header local-pvp-arcade-header">
          <button className="local-pvp-pause-trigger" onClick={() => setIsPaused(true)} aria-label="Pause match">Ⅱ PAUSE</button>
          <div className="local-pvp-round-label"><strong>WILD CARDS</strong><span>ROUND {round} · 1 VS 1 LOCAL PVP</span></div>
          <div className={"local-pvp-turn-indicator " + (activeSide === "player" ? "player-one-active" : "player-two-active")}>
            <small>{activeSide === "player" ? "PLAYER 1 TURN" : "PLAYER 2 TURN"}</small>
            <strong className={turnTime <= 5 ? "timer-danger" : ""}>{turnTime}s</strong>
          </div>
        </header>
        <section className="local-pvp-1v1-arena">
          <div className="local-pvp-team-side local-pvp-player2">
            <header><span>PLAYER 2</span><b>{playerTwo?.health > 0 ? "ACTIVE" : "K.O."}</b></header>
            <LocalPvPFighterPanel
              fighter={playerTwo}
              side="opponent"
              incomingAttack={pendingAttack?.targetId === playerTwo?.id ? pendingAttack : null}
              defenseTime={defenseTime}
              onResolve={resolveAttack}
            />
          </div>
          <div className="local-pvp-team-side local-pvp-player1">
            <header><span>PLAYER 1</span><b>{playerOne?.health > 0 ? "ACTIVE" : "K.O."}</b></header>
            <LocalPvPFighterPanel
              fighter={playerOne}
              side="player"
              incomingAttack={pendingAttack?.targetId === playerOne?.id ? pendingAttack : null}
              defenseTime={defenseTime}
              onResolve={resolveAttack}
            />
          </div>
        </section>
        <section className="local-pvp-2v2-attacks local-pvp-1v1-attacks">
          <header><span>ATTACK OPTIONS</span><b>{activeSide === "player" ? "PLAYER 1" : "PLAYER 2"} TURN</b></header>
          <div className="local-pvp-active-attackers">
            {activeFighter && targetFighter && (
              <AttackOptions
                character={activeFighter}
                opponent={targetFighter}
                setCharacter={noOp}
                setOpponent={noOp}
                setDamageDealt={noOp}
                setAttacksUsed={noOp}
                currentTurn="player"
                showCombatMessage={noOp}
                openingTurnActive={round === 1}
                localPvP
                playerKey={activePlayerKey}
                canAttack={phase === "fighting" && !pendingAttack && !activeFighter.turnFinished && !isPaused && !knockout}
                onPvPAttack={(index, selectedIds) => startAttack(activeFighter.id, index, selectedIds)}
              />
            )}
          </div>
        </section>
        <button
          type="button"
          className="local-pvp-finish-team-turn"
          disabled={phase !== "fighting" || attackPhaseComplete || isPaused || !activeFighter || activeFighter.turnFinished || Boolean(knockout)}
          onClick={() => activeFighter && finishFighterTurn(activeFighter.id)}
        >FINISH TURN <span>➜</span></button>
    {renderPlayerPane(playerTwo, playerOne, "player2", playerTwoActive, "local-pvp-player-two")}
          
          {renderPlayerPane(playerOne, playerTwo, "player1", playerOneActive, "local-pvp-player-one")}
        </div>

        {showRoundIntro && <RoundIntroOverlay roundNumber={round} opponentTeam={teams.opponent} playerTeam={teams.player} />}
        {knockout && <KnockoutOverlay fighter={knockout} defeatedTeam={knockout.defeatedTeam} />}
        {isPaused && !isFinal && <BattlePauseMenu onResume={() => setIsPaused(false)} onRestart={resetMatch} onCharacterSelect={() => navigate("/character-select")} onMainMenu={() => navigate("/")} showRematch />}
      </main>
    );
  }

  return (
    <main className="team-battle local-pvp-screen">
      <FestivalChallengePopup />
      <ComboPopup combo={comboState} />
      <ComboBreakPopup combo={comboBreakState ? { ...comboBreakState, onDismiss: () => setComboBreakState(null) } : null} />
      <header className="local-pvp-header local-pvp-arcade-header">
        <button className="local-pvp-pause-trigger" onClick={() => setIsPaused(true)} aria-label="Pause match">Ⅱ PAUSE</button>
        <div className="local-pvp-round-label"><strong>WILD CARDS</strong><span>ROUND {round}</span></div>
        <div className={"local-pvp-turn-indicator " + (activeSide === "player" ? "player-one-active" : "player-two-active")}>
          <small>{activeSide === "player" ? "PLAYER 1 TURN" : "PLAYER 2 TURN"}</small>
          <strong className={turnTime <= 5 ? "timer-danger" : ""}>{turnTime}s</strong>
        </div>
      </header>

      {showRoundIntro && <div className="local-pvp-round-intro">ROUND {round}<span>PLAYER 1 VS PLAYER 2</span></div>}

      <section className="local-pvp-2v2-arena">
        <div className="local-pvp-team-side local-pvp-player2">
          <header><span>CPU TEAM</span><b>{teams.opponent.filter((fighter) => fighter?.health > 0).length} ACTIVE</b></header>
          <div className="local-pvp-team-fighters">
            {teams.opponent.map((fighter) => fighter && <FighterStatus key={fighter.id} fighter={fighter} pendingAttack={pendingAttack} defenseTime={defenseTime} onResolve={resolveAttack} turnTransition={turnTransition === "opponent"} />)}
          </div>
        </div>
        <div className="local-pvp-team-side local-pvp-player1">
          <header><span>PLAYER TEAM</span><b>{teams.player.filter((fighter) => fighter?.health > 0).length} ACTIVE</b></header>
          <div className="local-pvp-team-fighters">
            {teams.player.map((fighter) => fighter && <FighterStatus key={fighter.id} fighter={fighter} pendingAttack={pendingAttack} defenseTime={defenseTime} onResolve={resolveAttack} turnTransition={turnTransition === "player"} />)}
          </div>
        </div>
      </section>

      {phase === "selecting-targets" && (
        <div className="local-pvp-target-modal-backdrop">
          <section className="local-pvp-target-modal" role="dialog" aria-modal="true">
            <header><span>WILD CARDS · ROUND {round}</span><h2>SELECT YOUR TARGETS</h2></header>
            <p>Choose one opponent for each available teammate. Each opponent can be assigned to only one teammate.</p>
            {teams.player.filter((fighter) => fighter?.health > 0).map((player) => (
              <div className="local-pvp-target-choice-group" key={player.id}>
                <div className="local-pvp-target-player"><img src={player.image} alt="" /><strong>{player.name}</strong><span>YOUR FIGHTER</span></div>
                <div className="local-pvp-target-opponents">
                  {teams.opponent.filter((opponent) => opponent?.health > 0 && (!Object.entries(roundTargets).some(([id,target]) => id !== player.id && target === opponent.id) || roundTargets[player.id] === opponent.id)).map((opponent) => (
                    <button type="button" key={opponent.id} className={roundTargets[player.id] === opponent.id ? "is-selected" : ""} onClick={() => selectRoundTarget(player.id, opponent.id)} aria-pressed={roundTargets[player.id] === opponent.id}>
                      <img src={opponent.image} alt="" /><strong>{opponent.name}</strong><small>HP {Math.max(0,Math.floor(opponent.health))}/{opponent.maximumHealth}</small>
                      {roundTargets[player.id] === opponent.id && <b>✓ TARGET LOCKED</b>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button className="local-pvp-confirm-targets" onClick={confirmRoundTargets} disabled={new Set(Object.values(roundTargets)).size < Math.min(teams.player.filter((fighter) => fighter?.health > 0).length, teams.opponent.filter((fighter) => fighter?.health > 0).length)}>CONFIRM TARGETS <span>➜</span></button>
          </section>
        </div>
      )}

      <section className="local-pvp-2v2-attacks">
        <header><span>ATTACK OPTIONS</span><b>{activeSide === "player" ? "PLAYER TEAM" : "CPU TEAM"} TURN</b></header>
        <div className="local-pvp-active-attackers">
          {activeTeam.map((fighter) => fighter && fighter.health > 0 && (
            <TeamAttackOptions key={fighter.id} fighter={fighter} opponent={opposingTeam.find((target) => target?.id === targetIds[fighter.id]) ?? defendingLiving[0] ?? null} isActive phase={phase} onAttack={startAttack} onFinishTurn={finishFighterTurn} />
          ))}
        </div>
      </section>
      <button
        type="button"
        className="local-pvp-finish-team-turn"
        disabled={phase !== "fighting" || attackPhaseComplete || isPaused || !activeTeam.some((fighter) => fighter?.health > 0 && !fighter.turnFinished)}
        onClick={() => {
          const nextFighter = activeTeam.find((fighter) => fighter?.health > 0 && !fighter.turnFinished);
          if (nextFighter) finishFighterTurn(nextFighter.id);
        }}
      >FINISH TURN <span>➜</span></button>

      {showRoundIntro && <RoundIntroOverlay roundNumber={round} opponentTeam={teams.opponent} playerTeam={teams.player} />}
      {knockout && <KnockoutOverlay fighter={knockout} defeatedTeam={knockout.defeatedTeam} />}
      {isPaused && !isFinal && <BattlePauseMenu onResume={() => setIsPaused(false)} onRestart={resetMatch} onCharacterSelect={() => navigate("/character-select")} onMainMenu={() => navigate("/")} showRematch />}
    </main>
  );
}

function FighterStatus({ fighter, pendingAttack, defenseTime, onResolve, turnTransition }) {
  const hp = Math.max(0, fighter.health);
  const mp = Math.max(0, fighter.mana);
  return (
    <article className={`local-pvp-fighter ${hp <= 0 ? "is-ko" : ""} ${fighter.turnFinished ? "fighter-turn-finished" : ""} ${turnTransition ? "turn-transition-out" : ""}`}>
      <div className="local-pvp-fighter-info">
        <strong>{fighter.name}</strong>
        <div className="local-pvp-fighter-stat-line"><span>HP</span><i className="local-pvp-meter"><b style={{ width: `${Math.max(0, hp / fighter.maximumHealth * 100)}%` }} /></i><em>{hp}/{fighter.maximumHealth}</em></div>
        <div className="local-pvp-fighter-stat-line"><span>MP</span><i className="local-pvp-meter mana"><b style={{ width: `${Math.max(0, mp / fighter.maximumMana * 100)}%` }} /></i><em>{mp}/{fighter.maximumMana}</em></div>
        <div className="local-pvp-fighter-mini-stats">
          <span>DEF {fighter.defense?.amount ?? fighter.defense ?? 0}</span>
          <span>AGI {fighter.agility ?? 0}</span>
          <span>CD {fighter.cooldown ?? 0}</span>
          <span>REC {fighter.recovery ?? 0}</span>
        </div>
      </div>
      {fighter.image && <img src={fighter.image} alt={fighter.name} />}
      <PoisonHUD fighter={fighter} />
      {pendingAttack?.targetId === fighter.id && (
        <div className="local-pvp-fighter-defense" role="dialog" aria-live="assertive">
          <strong>⚠ INCOMING ATTACK · {defenseTime}s</strong>
          <h4>{pendingAttack.attackName}</h4>
          {pendingAttack.attackImage && <img className="local-pvp-defense-attack-image" src={pendingAttack.attackImage} alt={pendingAttack.attackName} />}
          <div className="incoming-threats">
            <span className={getDamageThreat(Number(pendingAttack.damage) || 0).className}>DAMAGE: {getDamageThreat(Number(pendingAttack.damage) || 0).label} ({pendingAttack.damage})</span>
            <span className={getSpeedThreat(Number(pendingAttack.speed) || 0).className}>SPEED: {getSpeedThreat(Number(pendingAttack.speed) || 0).label} ({pendingAttack.speed})</span>
          </div>
          <div>
            <button disabled={getModifiedCharacterStat(fighter, "cooldown") <= 0 || defenseTime <= 0} onClick={() => onResolve("defend")}>BLOCK</button>
            <button disabled={defenseTime <= 0} onClick={() => onResolve("evade")}>EVADE</button>
            <button disabled={defenseTime <= 0} onClick={() => onResolve("take-damage")}>TAKE DAMAGE</button>
          </div>
        </div>
      )}
    </article>
  );
}
