import React, { useEffect, useCallback, useState } from "react";
import { aiDefendOrEvade } from "./AI.js";
import { normalDefendOrEvade } from "./AI_NormalDifficulty.js";
import { hardDefendOrEvade } from "./AI_HardDifficulty.js";
import { getModifiedAttackStat, getBakugoPassiveStage } from "./Modifiers.js";
import { loadKeybinds, normalizeKey } from "./Main Page/keybinds.js";
import { attackCharacter, canUseAttack, getOverdriveStage } from "./Health.js";
import StunTargetSelector from "./StunTargetSelector.jsx";
import "./BattleUI.css";
import { playGameSound } from "../audio/audioManager.js";

function isAttackAvailable(attack) {
  return canUseAttack(attack);
}

function getAttackCardType(attack) {
  const hasUses = Number.isInteger(attack.uses);
  const hasCooldown = Number(attack.turnCooldown) > 0;

  if (hasUses && hasCooldown) return "attack-limited-cooldown";
  if (hasUses) return "attack-limited";
  if (hasCooldown) return "attack-cooldown";

  return "attack-standard";
}

function AttackEffects({ attack }) {
  const buffs = Object.entries(attack.buff ?? {}).filter(
    ([, amount]) => typeof amount === "number" && amount !== 0,
  );
  const debuffs = Object.entries(attack.debuff ?? {}).filter(
    ([, amount]) => typeof amount === "number" && amount !== 0,
  );
  const healEffects = Object.entries(attack.heal?.buff ?? {}).filter(
    ([, amount]) => typeof amount === "number" && amount !== 0,
  );
  const poison = attack.poison;
  const hasPoison = Number(poison?.stacks) > 0 && Number(poison?.damagePerStack) > 0;
  const hasStun = Boolean(attack.stun);
  const hasSacrifice = Number(attack.sacrifice?.health) > 0;
  const hasRegeneration = Number(attack.regeneration?.amount) > 0;
  const hasHeal = Number(attack.heal?.amount) > 0;
  const hasCleanse = Boolean(attack.cleanse);
  const hasModifiers = Boolean(attack.attackModifiers || attack.characterModifiers);
  const hasEffects =
    buffs.length || debuffs.length || healEffects.length || hasPoison ||
    hasStun || hasSacrifice || hasRegeneration || hasHeal || hasCleanse ||
    hasModifiers || Boolean(attack.description);

  if (!hasEffects) return null;

  return (
    <div className="attack-effects-popup" role="tooltip">
      <h6>ATTACK EFFECTS</h6>
      {attack.description && (
        <p className="attack-effect-description">{attack.description}</p>
      )}
      {buffs.length > 0 && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading buff-heading">BUFFS</span>
          <div className="attack-effect-list">
            {buffs.map(([stat, amount]) => (
              <span key={stat} className="attack-effect buff">
                {stat.toUpperCase()} {amount > 0 ? "+" : ""}{amount}
              </span>
            ))}
          </div>
        </div>
      )}
      {debuffs.length > 0 && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading debuff-heading">DEBUFFS</span>
          <div className="attack-effect-list">
            {debuffs.map(([stat, amount]) => (
              <span key={stat} className="attack-effect debuff">
                {stat.toUpperCase()} {amount > 0 ? "+" : ""}{amount}
              </span>
            ))}
          </div>
        </div>
      )}
      {healEffects.length > 0 && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading heal-heading">HEAL / SUPPORT BUFFS</span>
          <div className="attack-effect-list">
            {healEffects.map(([stat, amount]) => (
              <span key={stat} className="attack-effect heal">
                {stat.toUpperCase()} {amount > 0 ? "+" : ""}{amount}
              </span>
            ))}
          </div>
        </div>
      )}
      {hasHeal && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading heal-heading">HEALING</span>
          <span className="attack-effect heal">
            {attack.heal.amount} HP · TARGET: {(attack.heal.target ?? "self").toUpperCase()}
          </span>
        </div>
      )}
      {hasRegeneration && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading regeneration-heading">REGENERATION</span>
          <span className="attack-effect regeneration-effect">
            +{attack.regeneration.amount} HP PER TURN · {attack.regeneration.duration ?? 1} TURN{Number(attack.regeneration.duration ?? 1) === 1 ? "" : "S"}
          </span>
          {Object.keys(attack.regeneration.onExpireDebuff ?? {}).length > 0 && (
            <span className="attack-effect debuff">EXPIRY PENALTY: {Object.entries(attack.regeneration.onExpireDebuff).map(([stat, amount]) => `${stat.toUpperCase()} -${amount}`).join(" · ")}</span>
          )}
        </div>
      )}
      {hasPoison && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading poison-heading">POISON</span>
          <span className="attack-effect poison-effect">
            {poison.stacks} STACK{Number(poison.stacks) === 1 ? "" : "S"} · {poison.damagePerStack} DAMAGE EACH TURN PER STACK
          </span>
        </div>
      )}
      {hasStun && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading stun-heading">STUN</span>
          <span className="attack-effect stun-effect">
            {attack.stun.type === "selected" ? `${attack.stun.amount ?? 1} SELECTED ATTACK(S)` : `${attack.stun.amount ?? 1} OPPONENT ATTACK(S)`}
            {attack.stun.duration ? ` · ${attack.stun.duration} ROUND${Number(attack.stun.duration) === 1 ? "" : "S"}` : ""}
          </span>
        </div>
      )}
      {hasSacrifice && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading sacrifice-heading">HEALTH SACRIFICE</span>
          <span className="attack-effect sacrifice-effect">PAY {attack.sacrifice.health} HP TO ACTIVATE</span>
        </div>
      )}
      {hasCleanse && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading cleanse-heading">CLEANSE</span>
          <span className="attack-effect cleanse-effect">
            {[
              attack.cleanse.poison && "REMOVE POISON",
              attack.cleanse.debuffs && "REMOVE DEBUFFS",
              attack.cleanse.all && "REMOVE ALL STATUS EFFECTS",
            ].filter(Boolean).join(" · ") || "STATUS EFFECT REMOVAL"}
          </span>
        </div>
      )}
      {hasModifiers && (
        <div className="attack-effect-group">
          <span className="attack-effect-heading modifier-heading">SPECIAL MODIFIERS</span>
          <span className="attack-effect modifier-effect">TEMPORARY ATTACK / CHARACTER STAT MODIFIERS</span>
        </div>
      )}
    </div>
  );
}

function AttackOptions({
  character,
  opponent,
  setCharacter,
  setOpponent,
  setDamageDealt,
  setAttacksUsed,
  currentTurn,
  showCombatMessage,
  openingTurnActive = false,
  difficulty = "Easy",
  localPvP = false,
  playerKey = "player1",
  canAttack = true,
  onPvPAttack,
  onCombatEffect,
  onComboEvent,
  onPoisonApplied,
}) {
  const [pendingStunAttack, setPendingStunAttack] = useState(null);
  const openingTurnAttackLimitReached =
    openingTurnActive &&
    character.attacks.filter((attack) => attack.state === false).length >= 4;
  const handleAttack = useCallback(
    (index, selectedAttackIds = [], overdriveActivated = false) => {
      const attack = character.attacks[index];

      if (
        !attack ||
        (!localPvP && currentTurn !== "player") ||
        (localPvP && !canAttack) ||
        !isAttackAvailable(attack) ||
        openingTurnAttackLimitReached
      ) {
        return;
      }

      if (localPvP) {
        onPvPAttack?.(index, selectedAttackIds, overdriveActivated);
        return;
      }

      const stunOptions = {
        fighters: [character, opponent],
        selectedAttackIds,
        overdriveActivated,
      };

      const opponentHealthBefore = Math.max(0, Number(opponent.health) || 0);
      const result = attack.heal?.target === "self"
        ? attackCharacter(attack, character, opponent, 0, stunOptions)
        : difficulty === "Hard"
          ? hardDefendOrEvade(attack, character, opponent, stunOptions)
          : difficulty === "Normal"
            ? normalDefendOrEvade(attack, character, opponent, stunOptions)
            : aiDefendOrEvade(attack, character, opponent, stunOptions);

      if (!result) {
        showCombatMessage(overdriveActivated && Number(character.health) <= Number(getOverdriveStage(character)?.healthCost ?? 0)
          ? "NOT ENOUGH HEALTH TO PAY THE OVERDRIVE COST!"
          : "NOT ENOUGH MANA!", "hit");
        return;
      }

      setCharacter({ ...result.attacker });
      setOpponent({ ...result.defender });

      const damage = Math.max(
        0,
        opponentHealthBefore - Math.max(0, Number(result.defender?.health) || 0),
      );
      if (damage > 0) setDamageDealt((previous) => previous + damage);

      const effectStats = [
        ...Object.entries(result.buffsApplied ?? {}).map(([stat, amount]) => ({ stat, amount, kind: "buff" })),
        ...Object.entries(result.debuffsApplied ?? {}).map(([stat, amount]) => ({ stat, amount, kind: "debuff" })),
      ].filter((effect) => Number(effect.amount) !== 0);
      if (result.stunnedAttacks?.length) {
        effectStats.push({ stat: "stun", amount: 1, kind: "debuff" });
      }
      const physicalDamage = Math.max(0, Number(result.damageReceived) || 0);
      const tier = physicalDamage >= 70 ? "fatal" : physicalDamage >= 45 ? "heavy" : physicalDamage >= 20 ? "effective" : "light";
      const damageAndDebuffs = effectStats
        .filter((effect) => effect.kind === "debuff")
        .map(({ stat, amount, kind }) => ({ stat, kind, label: stat === "stun" ? "STUN APPLIED" : `${kind === "buff" ? "↑" : "↓"} ${stat.toUpperCase()} ${amount > 0 ? "+" : ""}${amount}` }));
      // The physical strike is the first hit. A health-draining debuff is
      // a distinct follow-up impact, presented just after the physical hit.
      const debuffDamage = Math.max(0, -Number(result.debuffsApplied?.health ?? 0));
      const hasOtherDebuff = damageAndDebuffs.some((effect) => effect.stat !== "health");
      // Every poison stack is an independent combo hit, just like a separate damage instance.
      (result.poisonApplied ?? []).forEach(() => onComboEvent?.(true));
      if ((result.poisonApplied ?? []).length > 0) {
        const stackCount = result.poisonApplied.length;
        onPoisonApplied?.(stackCount);
        onCombatEffect?.({ target: "opponent", type: "poison-stack", damage: 0, tier: "light", message: `+${stackCount} POISON ${stackCount === 1 ? "STACK" : "STACKS"}`, effects: [] });
      }
      if (physicalDamage > 0) onComboEvent?.(true);
      if (debuffDamage > 0) {
        window.setTimeout(() => {
          onComboEvent?.(true);
          onCombatEffect?.({
            target: "opponent",
            type: "debuff-drain",
            damage: debuffDamage,
            tier: debuffDamage >= 70 ? "fatal" : debuffDamage >= 45 ? "heavy" : debuffDamage >= 20 ? "effective" : "light",
            message: "DEBUFF HIT!",
            effects: damageAndDebuffs.filter((effect) => effect.stat === "health"),
          });
        }, 1450);
      } else if (physicalDamage === 0 && debuffDamage === 0 && hasOtherDebuff) {
        onComboEvent?.(true);
      } else if (physicalDamage === 0 && debuffDamage === 0 && damageAndDebuffs.length === 0) {
        onComboEvent?.(false);
      }
      const selfBuffs = effectStats
        .filter((effect) => effect.kind === "buff")
        .map(({ stat, amount, kind }) => ({ stat, kind, label: `${kind === "buff" ? "↑" : "↓"} ${stat.toUpperCase()} ${amount > 0 ? "+" : ""}${amount}` }));

      // Stage the full exchange: attacker lunge, defender reaction, then result.
      onCombatEffect?.({
        target: "player",
        type: "attack",
        damage: 0,
        tier: "light",
        message: "",
        effects: [],
      });

      const defenderReactionType = result.action === "defend"
        ? "blocked"
        : result.action === "evade" && result.evaded
          ? "evaded"
          : "reaction";
      window.setTimeout(() => {
        onCombatEffect?.({
          target: "opponent",
          type: defenderReactionType,
          damage: 0,
          tier: "light",
          message: result.action === "defend"
            ? "BLOCKED!"
            : result.action === "evade"
              ? result.evaded ? "EVADED!" : "FAILED TO EVADE!"
              : "",
          effects: [],
        });
      }, 120);

      window.setTimeout(() => {
        if (physicalDamage > 0 || damageAndDebuffs.length > 0) {
          onCombatEffect?.({
            target: "opponent",
            type: physicalDamage > 0 ? "damage" : "status",
            damage: physicalDamage,
            tier,
            message: "",
            effects: damageAndDebuffs.filter((effect) => effect.stat !== "health"),
          });
        }
      }, 640);

      const healingReceived = Math.max(0, Number(result.healingReceived ?? result.buffsApplied?.health) || 0);
      if (healingReceived > 0 || selfBuffs.length) {
        window.setTimeout(() => {
          onCombatEffect?.({
            target: "player",
            type: healingReceived > 0 ? "heal" : "status",
            damage: healingReceived,
            tier: "light",
            message: healingReceived > 0 ? "HEALED!" : "",
            effects: selfBuffs.filter((effect) => effect.stat !== "health"),
          });
        }, 800);
      }

      setAttacksUsed((previous) => previous + 1);
      const resultMessageDelay = physicalDamage > 0 || damageAndDebuffs.length > 0 || debuffDamage > 0 ? 3000 : 700;
      window.setTimeout(() => {
        showCombatMessage(`${character.name} uses ${attack.name}!`, "attack");

        if (result.action === "defend") {
          showCombatMessage(
            `${opponent.name} blocked ${attack.name}!`,
            "blocked",
          );
        } else if (result.action === "evade") {
          showCombatMessage(`${opponent.name} evaded ${attack.name}!`, "evaded");
        } else if (result.action === "attack" && result.evaded === false) {
          showCombatMessage("💥 FAILED TO EVADE!", "hit");
        } else if (damage > 0) {
          showCombatMessage(`${damage} DAMAGE DEALT!`, "hit");
        }

        if (result.buffNotAppliedReason) {
          const reason =
            result.buffNotAppliedReason === "evaded" ? "evaded" : "blocked";

          showCombatMessage(
            `BUFF NOT APPLIED — ATTACK WAS ${reason.toUpperCase()}!`,
            "blocked",
          );
        }

        Object.entries(result.buffsApplied ?? {}).forEach(([stat, amount]) => {
          if (typeof amount === "number" && amount !== 0) {
            showCombatMessage(
              `✨ ${stat.toUpperCase()} ${amount > 0 ? "+" : ""}${amount}`,
              "buff",
            );
          }
        });

        Object.entries(result.debuffsApplied ?? {}).forEach(([stat, amount]) => {
          if (typeof amount === "number" && amount !== 0) {
            showCombatMessage(
              `💀 ${stat.toUpperCase()} ${amount > 0 ? "+" : ""}${amount}`,
              "debuff",
            );
          }
        });
      }, resultMessageDelay);
    },
    [
      character,
      currentTurn,
      opponent,
      setCharacter,
      setOpponent,
      setDamageDealt,
      setAttacksUsed,
      showCombatMessage,
      openingTurnAttackLimitReached,
      difficulty,
      localPvP,
      canAttack,
      onPvPAttack,
      onCombatEffect,
      onComboEvent,
    ],
  );

  const startAttack = useCallback(
    (index) => {
      const attack = character.attacks[index];
      const overdriveStage = attack?.overdrive ? getOverdriveStage(character) : null;
      // Automatically apply the highest eligible Overdrive stage when affordable.
      const overdriveActivated = Boolean(
        attack?.overdrive &&
        overdriveStage &&
        Number(character.health) > Math.max(0, Number(overdriveStage.healthCost) || 0)
      );

      if (
        !attack ||
        (!localPvP && currentTurn !== "player") ||
        (localPvP && !canAttack) ||
        !isAttackAvailable(attack) ||
        openingTurnAttackLimitReached
      ) {
        return;
      }

      // Every valid attack selection gets its dedicated impact sound,
      // including attacks that open the stun-target picker.
      playGameSound("attack");

      // In PvP, selected-type stun attacks still open the existing target picker.
      if (attack.stun?.type === "selected") {
        const eligibleAttacks = (opponent.attacks ?? []).filter(
          (enemyAttack) => (enemyAttack.stunned?.remainingRounds ?? 0) <= 0,
        );

        // Don't open an empty selection window.
        if (eligibleAttacks.length > 0) {
          setPendingStunAttack(index);
          return;
        }
      }

      // Ordinary attacks and other stun types resolve normally.
      handleAttack(index, [], overdriveActivated);
    },
    [
      character,
      opponent.attacks,
      currentTurn,
      openingTurnAttackLimitReached,
      handleAttack,
      localPvP,
      canAttack,
    ],
  );

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((!localPvP && currentTurn !== "player") ||
          (localPvP && !canAttack) ||
          pendingStunAttack !== null) return;

      const key = normalizeKey(event.key);
      if (localPvP && !canAttack) return;
      const playerBinds = loadKeybinds()[playerKey];

      const index = playerBinds.attacks.findIndex(
        (boundKey) => normalizeKey(boundKey) === key,
      );

      if (
        index === -1 ||
        !isAttackAvailable(character.attacks[index]) ||
        openingTurnAttackLimitReached
      ) {
        return;
      }

      event.preventDefault();
      startAttack(index);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    character.attacks,
    currentTurn,
    startAttack,
    openingTurnAttackLimitReached,
    pendingStunAttack,
    localPvP,
    playerKey,
    canAttack,
  ]);

  return (
    <>
      <div
        id="attackSection"
        className="d-flex justify-content-center w-100 my-3"
      >
        <div id="attack" className="card w-100">
          <div id="attackHeader" className="card-header text-center fw-bold">
            Attack Options
          </div>

          <div id="attackBody" className="card-body">
            {character.passives?.explosiveAdrenaline?.enabled && (() => {
              const passiveStage = getBakugoPassiveStage(character);
              return (
                <div className={`bakugo-passive-status ${passiveStage ? "is-active" : "is-dormant"} ${passiveStage && Number(passiveStage.healthPercent) <= 20 ? "stage-3" : passiveStage && Number(passiveStage.healthPercent) <= 45 ? "stage-2" : passiveStage ? "stage-1" : ""}`} role="status">
                  <strong>💥 EXPLOSIVE ADRENALINE</strong>
                  <span>{passiveStage
                    ? `ACTIVE · +${Math.round((passiveStage.attackSpeedMultiplier - 1) * 100)}% ATTACK SPEED · +${passiveStage.agility} AGILITY`
                    : "DORMANT · BONUSES ACTIVATE BELOW 70% HP"}</span>
                </div>
              );
            })()}
            <div
              id="attackList"
              className="d-flex flex-row flex-nowrap gap-3 overflow-x-auto pb-2"
            >
              {character.attacks.map((attack, index) => {
                const modifiedDamage = getModifiedAttackStat(
                  attack,
                  character,
                  "damage",
                );

                const modifiedSpeed = getModifiedAttackStat(
                  attack,
                  character,
                  "speed",
                );

                const modifiedCost = getModifiedAttackStat(
                  attack,
                  character,
                  "cost",
                );

                const overdriveStage = attack.overdrive ? getOverdriveStage(character) : null;

                return (
                  <div className="attack-card-wrapper" key={attack.name}>
                    <button
                      id={`attackCard${index}`}
                      type="button"
                      className={`card text-start p-3 attack-card ${getAttackCardType(attack)} ${
                        Number(attack.sacrifice?.health) > 0
                          ? "attack-sacrifice"
                          : ""
                      } ${!isAttackAvailable(attack) ? "attack-unavailable" : ""}
${(attack.stunned?.remainingRounds ?? 0) > 0 ? "attack-stunned" : ""}
${character.id === "bakugo" && getBakugoPassiveStage(character) ? "bakugo-adrenaline-attack" : ""}
${character.id === "bakugo" && getBakugoPassiveStage(character) && Number(getBakugoPassiveStage(character).healthPercent) <= 20 ? "bakugo-adrenaline-attack-stage-3" : character.id === "bakugo" && getBakugoPassiveStage(character) && Number(getBakugoPassiveStage(character).healthPercent) <= 45 ? "bakugo-adrenaline-attack-stage-2" : ""}`}
                      style={{ minWidth: "158px" }}
                      disabled={
                        (!localPvP && currentTurn !== "player") ||
                        (localPvP && !canAttack) ||
                        !isAttackAvailable(attack) ||
                        openingTurnAttackLimitReached
                      }
                      onClick={() => startAttack(index)}
                    >
                      <img
                        id={`attackImage${index}`}
                        src={attack.image}
                        className="card-img-top attack-image"
                        alt={attack.name}
                        loading="lazy"
                      />

                      {(attack.stunned?.remainingRounds ?? 0) > 0 && (
                        <div className="stun-card-overlay">
                          <span className="stun-lock-icon">🔒</span>
                          <strong>STUNNED</strong>
                          <small>
                            {attack.stunned.remainingRounds} ROUNDS REMAINING
                          </small>
                        </div>
                      )}

                      <h5 id={`attackName${index}`} className="text-center">
                        {attack.name}
                      </h5>

                      <div id={`attackStats${index}`} className="attack-stats">
                        <span className="attack-damage">
                          DAMAGE: {modifiedDamage}
                        </span>

                        <span className="attack-speed">
                          SPEED: {modifiedSpeed}
                        </span>
                      </div>

                      {attack.overdrive && character.id === "bakugo" && (
                        <div className={`bakugo-overdrive-card-info ${overdriveStage ? "is-ready" : "is-locked"}`}>
                          {overdriveStage ? (
                            <>
                              <strong>💥 OVERDRIVE ACTIVE</strong>
                              <span>HP SACRIFICE: −{overdriveStage.healthCost}</span>
                              <span>+{overdriveStage.damageBonus} DAMAGE · +{overdriveStage.speedBonus} SPEED</span>
                            </>
                          ) : (
                            <>
                              <strong>⚡ OVERDRIVE</strong>
                              <span>ACTIVATES AT {Math.max(...(character.overdrive?.stages ?? []).map((stage) => Number(stage.healthPercent) || 0))}% HP OR LOWER</span>
                            </>
                          )}
                        </div>
                      )}
                      <div className="attack-cost attack-resource-details">
                        <span className="attack-mana-cost">
                          COST: {modifiedCost} MANA
                        </span>

                        {Number(attack.sacrifice?.health) > 0 && (
                          <span className="attack-sacrifice-cost">
                            HEALTH SACRIFICE: {attack.sacrifice.health}
                          </span>
                        )}

                        {(Number.isInteger(attack.uses) || Number.isInteger(attack.remainingUses)) && (
                          <span className="attack-availability-info attack-uses-info">
                            USES: {attack.remainingUses ?? attack.uses}/
                            {attack.uses ?? attack.remainingUses}
                          </span>
                        )}

                        {(Number(attack.turnCooldown) > 0 || Number(attack.cooldownRemaining) > 0) && (
                          <span className="attack-availability-info attack-cooldown-info">
                            {(Number(attack.cooldownRemaining) || 0) > 0
                              ? `COOLDOWN: ${attack.cooldownRemaining} ROUNDS`
                              : "COOLDOWN: READY"}
                          </span>
                        )}
                      </div>
                    </button>

                    <AttackEffects attack={attack} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {pendingStunAttack !== null && (
        <StunTargetSelector
          fighter={opponent}
          amount={character.attacks[pendingStunAttack]?.stun?.amount ?? 1}
          onConfirm={(selectedIds) => {
            const attackIndex = pendingStunAttack;

            setPendingStunAttack(null);
            const selectedAttack = character.attacks[attackIndex];
            const activeStage = selectedAttack?.overdrive ? getOverdriveStage(character) : null;
            const autoOverdrive = Boolean(
              selectedAttack?.overdrive &&
              activeStage &&
              Number(character.health) > Math.max(0, Number(activeStage.healthCost) || 0)
            );
            handleAttack(attackIndex, selectedIds, autoOverdrive);
          }}
          onCancel={() => setPendingStunAttack(null)}
        />
      )}
    </>
  );
}

export default AttackOptions;
