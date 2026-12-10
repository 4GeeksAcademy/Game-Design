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
  const knockoutTimerRef = useRef(null);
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
      if (isFinal && !knockout) {
    return (
      <BattleResultScreen
        won={resultWon}
        defeated={resultDefeated}
        winner={resultWinner}
        damageDealt={0}
        combatDefense={0}
        attacksUsed={0}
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
    const activeFighter = activeTeam[0];
    const targetFighter = defendingLiving[0];
    const noOp = () => {};
    const activePlayerKey = activeSide === "player" ? "player1" : "player2";

    return (
      <main className="team-battle local-pvp-screen local-pvp-1v1">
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
          <div className="local-pvp-1v1-arena-divider" aria-hidden="true" />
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

        {(showRoundIntro || knockout) && !isFinal && !knockout && (
          <RoundIntroOverlay roundNumber={round} opponentTeam={teams.opponent} playerTeam={teams.player} />
        )}
        {knockout && <KnockoutOverlay fighter={knockout} defeatedTeam={knockout.defeatedTeam} />}
        {isPaused && !isFinal && (
          <BattlePauseMenu
            onResume={() => setIsPaused(false)}
            onRestart={resetMatch}
            onCharacterSelect={() => navigate("/character-select")}
            onMainMenu={() => navigate("/")}
            showRematch
          />
        )}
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

      {showRoundIntro && <RoundIntroOverlay roundNumber={round} opponentTeam={teams.opponent} playerTeam={teams.player} />}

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
            <TeamAttackOptions key={fighter.id} fighter={fighter} isActive phase={phase} onAttack={startAttack} onFinishTurn={finishFighterTurn} />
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
