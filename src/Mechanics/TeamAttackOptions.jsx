import React, { useState } from "react";
import StunTargetSelector from "./StunTargetSelector.jsx";
import { getModifiedAttackStat } from "./Modifiers.js";
import { canUseAttack } from "./Health.js";
import { playGameSound } from "../audio/audioManager.js";

function getTeamAttackCardType(attack) {
  const hasUses = Number.isInteger(attack.uses);
  const hasCooldown = Number(attack.turnCooldown) > 0;

  if (hasUses && hasCooldown) return "team-attack-limited-cooldown";
  if (hasUses) return "team-attack-limited";
  if (hasCooldown) return "team-attack-cooldown";

  return "team-attack-standard";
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
    <div className="team-attack-effects" role="tooltip">
      <h6 className="team-effects-title">ATTACK EFFECTS</h6>
      {attack.description && <p className="team-effect-description">{attack.description}</p>}
      {buffs.length > 0 && (
        <div className="team-effects-group">
          <span className="team-effect-heading buff-heading">BUFFS</span>
          {buffs.map(([stat, amount]) => (
            <span className="team-effect buff" key={`buff-${stat}`}>
              {stat.toUpperCase()} {amount > 0 ? "+" : ""}{amount}
            </span>
          ))}
        </div>
      )}
      {debuffs.length > 0 && (
        <div className="team-effects-group">
          <span className="team-effect-heading debuff-heading">DEBUFFS</span>
          {debuffs.map(([stat, amount]) => (
            <span className="team-effect debuff" key={`debuff-${stat}`}>
              {stat.toUpperCase()} {amount > 0 ? "+" : ""}{amount}
            </span>
          ))}
        </div>
      )}
      {healEffects.length > 0 && (
        <div className="team-effects-group">
          <span className="team-effect-heading heal-heading">HEAL / SUPPORT BUFFS</span>
          {healEffects.map(([stat, amount]) => (
            <span className="team-effect heal" key={`heal-${stat}`}>
              {stat.toUpperCase()} {amount > 0 ? "+" : ""}{amount}
            </span>
          ))}
        </div>
      )}
      {hasHeal && (
        <div className="team-effects-group">
          <span className="team-effect-heading heal-heading">HEALING</span>
          <span className="team-effect heal">{attack.heal.amount} HP · TARGET: {(attack.heal.target ?? "self").toUpperCase()}</span>
        </div>
      )}
      {hasRegeneration && (
        <div className="team-effects-group">
          <span className="team-effect-heading regeneration-heading">REGENERATION</span>
          <span className="team-effect regeneration-effect">
            +{attack.regeneration.amount} HP PER TURN · {attack.regeneration.duration ?? 1} TURN{Number(attack.regeneration.duration ?? 1) === 1 ? "" : "S"}
          </span>
          {Object.keys(attack.regeneration.onExpireDebuff ?? {}).length > 0 && (
            <span className="team-effect debuff">EXPIRY PENALTY: {Object.entries(attack.regeneration.onExpireDebuff).map(([stat, amount]) => `${stat.toUpperCase()} -${amount}`).join(" · ")}</span>
          )}
        </div>
      )}
      {hasPoison && (
        <div className="team-effects-group">
          <span className="team-effect-heading poison-heading">POISON</span>
          <span className="team-effect poison-effect">
            {poison.stacks} STACK{Number(poison.stacks) === 1 ? "" : "S"} · {poison.damagePerStack} DAMAGE EACH TURN PER STACK
          </span>
        </div>
      )}
      {hasStun && (
        <div className="team-effects-group">
          <span className="team-effect-heading stun-heading">STUN</span>
          <span className="team-effect stun-effect">
            {attack.stun.type === "selected" ? `${attack.stun.amount ?? 1} SELECTED ATTACK(S)` : `${attack.stun.amount ?? 1} OPPONENT ATTACK(S)`}
            {attack.stun.duration ? ` · ${attack.stun.duration} ROUND${Number(attack.stun.duration) === 1 ? "" : "S"}` : ""}
          </span>
        </div>
      )}
      {hasSacrifice && (
        <div className="team-effects-group">
          <span className="team-effect-heading sacrifice-heading">HEALTH SACRIFICE</span>
          <span className="team-effect sacrifice-effect">PAY {attack.sacrifice.health} HP TO ACTIVATE</span>
        </div>
      )}
      {hasCleanse && (
        <div className="team-effects-group">
          <span className="team-effect-heading cleanse-heading">CLEANSE</span>
          <span className="team-effect cleanse-effect">
            {[
              attack.cleanse.poison && "REMOVE POISON",
              attack.cleanse.debuffs && "REMOVE DEBUFFS",
              attack.cleanse.all && "REMOVE ALL STATUS EFFECTS",
            ].filter(Boolean).join(" · ") || "STATUS EFFECT REMOVAL"}
          </span>
        </div>
      )}
      {hasModifiers && (
        <div className="team-effects-group">
          <span className="team-effect-heading modifier-heading">SPECIAL MODIFIERS</span>
          <span className="team-effect modifier-effect">TEMPORARY ATTACK / CHARACTER STAT MODIFIERS</span>
        </div>
      )}
    </div>
  );
}

export default function TeamAttackOptions({
  fighter,
  isActive,
  phase,
  lockDuringAllyAttack = false,
  allowSimultaneousActions = false,
  onAttack,
  onFinishTurn,
  opponent = null,
  heading = "ATTACKS",
  showFighterName = true,
}) {
  const [pendingStunAttack, setPendingStunAttack] = useState(null);
  if (!fighter) return null;

  const canFinishTurn =
    phase === "fighting" &&
    (allowSimultaneousActions || isActive) &&
    fighter.health > 0 &&
    !fighter.turnFinished;

  const canUseAttacks = canFinishTurn && !lockDuringAllyAttack;

  return (
    <section
      className={`player-attack-panel ${
        isActive ? "is-active" : "is-inactive"
      }`}
    >
      <header className="attack-panel-header">
        {showFighterName && <h3>{fighter.name}</h3>}
        <span>{heading}</span>
      </header>

      <div className="team-attack-grid">
        {fighter.attacks.map((attack, index) => {
          const modifiedDamage = getModifiedAttackStat(
            attack,
            fighter,
            "damage",
          );

          const modifiedSpeed = getModifiedAttackStat(attack, fighter, "speed");

          const modifiedCost = getModifiedAttackStat(attack, fighter, "cost");
          const hasEnoughMana = fighter.mana >= modifiedCost;
          const attackAvailable = canUseAttack(attack);

          const usable = canUseAttacks && attackAvailable && hasEnoughMana;

          const isSacrifice = Number(attack.sacrifice?.health) > 0;

          return (
            <div className="team-attack-wrapper" key={`${fighter.id}-${index}`}>
              <button
                type="button"
                className={`team-attack-card ${getTeamAttackCardType(
                  attack,
                )} ${isSacrifice ? "team-attack-sacrifice" : ""} ${
                  (attack.stunned?.remainingRounds ?? 0) > 0
                    ? "team-attack-stunned"
                    : ""
                }`}
                disabled={!usable}
                onClick={() => {
                  playGameSound("attack");
                  if (attack.stun && opponent) setPendingStunAttack(index);
                  else onAttack(fighter.id, index, []);
                }}
              >
                {isSacrifice && (
                  <span className="team-attack-sacrifice-header">
                    HEALTH SACRIFICE
                  </span>
                )}

                {attack.image ? (
                  <img
                    className="team-attack-image"
                    src={attack.image}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <div className="team-attack-image-placeholder">NO IMAGE</div>
                )}
                {(attack.stunned?.remainingRounds ?? 0) > 0 && (
                  <div className="team-stun-overlay">
                    <span className="stun-lock-icon">🔒</span>
                    <strong>STUNNED</strong>
                    <small>
                      {attack.stunned.remainingRounds} ROUNDS REMAINING
                    </small>
                  </div>
                )}
                <strong className="team-attack-name">{attack.name}</strong>

                <span className="team-attack-damage">
                  DAMAGE: {modifiedDamage}
                </span>

                <span className="team-attack-speed">
                  SPEED: {modifiedSpeed}
                </span>

                <div className="team-attack-cost">
                  <span>COST: {modifiedCost} MANA</span>

                  {Number.isInteger(attack.uses) && (
                    <span className="team-attack-availability">
                      USES: {attack.remainingUses ?? attack.uses}/{attack.uses}
                    </span>
                  )}

                  {Number(attack.turnCooldown) > 0 && (
                    <span className="team-attack-availability">
                      {(attack.cooldownRemaining ?? 0) > 0
                        ? `COOLDOWN: ${attack.cooldownRemaining} ROUNDS`
                        : "COOLDOWN: READY"}
                    </span>
                  )}

                  {isSacrifice && (
                    <span className="team-attack-sacrifice-cost">
                      COST: {attack.sacrifice.health} HEALTH
                    </span>
                  )}
                </div>
              </button>

              <AttackEffects attack={attack} />
            </div>
          );
        })}
      </div>

      {pendingStunAttack !== null && opponent && (
        <StunTargetSelector
          fighter={opponent}
          amount={fighter.attacks[pendingStunAttack]?.stun?.amount ?? 1}
          onConfirm={(selectedIds) => {
            const selectedIndex = pendingStunAttack;
            setPendingStunAttack(null);
            onAttack(fighter.id, selectedIndex, selectedIds);
          }}
          onCancel={() => setPendingStunAttack(null)}
        />
      )}
      <button
        type="button"
        className="finish-turn-button"
        disabled={!canFinishTurn}
        onClick={() => onFinishTurn(fighter.id)}
      >
        {fighter.turnFinished ? "TURN FINISHED" : "FINISH TURN"}
      </button>
    </section>
  );
}
