import React from "react";
import StatBar from "./StatBar.jsx";
import { getModifiedCharacterStat } from "./Modifiers.js";
import PoisonHUD from "./PoisonHUD.jsx";
import { getDamageThreat, getSpeedThreat } from "./AttackThreat.js";
import "./BattleUI.css";

export default function LocalPvPFighterPanel({ fighter, side = "player", incomingAttack = null, defenseTime = 0, onResolve = () => {}, turnTransition = false }) {
  if (!fighter) return null;
  const isPlayer = side === "player";
  const health = Math.max(0, fighter.health ?? 0);
  const mana = Math.max(0, fighter.mana ?? 0);
  const healthPct = fighter.maximumHealth > 0 ? Math.min(100, health / fighter.maximumHealth * 100) : 0;
  const manaPct = fighter.maximumMana > 0 ? Math.min(100, mana / fighter.maximumMana * 100) : 0;
  const hasStunnedAttacks = fighter.attacks?.some((attack) => (attack.stunned?.remainingRounds ?? 0) > 0);
  const panelId = isPlayer ? "character" : "opponent";
  const portraitId = isPlayer ? "characterPortraitWrapper" : "opponentPortraitWrapper";
  const imageId = isPlayer ? "characterImage" : "opponentImage";
  const nameId = isPlayer ? "characterName" : "opponentName";
  const statsId = isPlayer ? "characterStats" : "opponentStats";
  const compactId = isPlayer ? "characterCompactStats" : "opponentCompactStats";
  return (
    <section className={`local-pvp-fighter-status ${isPlayer ? "local-pvp-own" : "local-pvp-rival"} ${turnTransition ? "turn-transition-out" : ""}`}>
      <div id={panelId} className="battle-status-panel">
        <div id={portraitId} className={hasStunnedAttacks ? "fighter-stunned" : ""}>
          <img id={imageId} src={fighter.image} alt={fighter.name} />
          <div id={isPlayer ? "characterSideMeters" : "opponentSideMeters"}>
            <div className="verticalMeterGroup">
              <div className="verticalMeter healthMeter" title="Health">
                <div className="verticalMeterFill" style={{ height: `${healthPct}%` }} />
                <span>H</span>
              </div>
              <strong className="verticalMeterValue">{health}/{fighter.maximumHealth}</strong>
              <small>Health</small>
            </div>
            <div className="verticalMeterGroup">
              <div className="verticalMeter manaMeter" title="Mana">
                <div className="verticalMeterFill" style={{ height: `${manaPct}%` }} />
                <span>M</span>
              </div>
              <strong className="verticalMeterValue">{mana}/{fighter.maximumMana}</strong>
              <small>Mana</small>
            </div>
          </div>
        </div>
        <div id={isPlayer ? "characterInfo" : "opponentInfo"} className="local-pvp-fighter-info">
          <p id={isPlayer ? "characterHeader" : "opponentHeader"}>{isPlayer ? "PLAYER 1" : "PLAYER 2"}</p>
          <h2 id={nameId}>{fighter.name}</h2>
          <div id={statsId} className="local-pvp-fighter-statbars">
            <StatBar label="Defense" icon="🛡️" current={getModifiedCharacterStat(fighter, "defense")} maximum={100} color="secondary" />
            <StatBar label="Agility" icon="⚡" current={getModifiedCharacterStat(fighter, "agility")} maximum={100} color="warning" />
          </div>
          <div id={compactId} className="local-pvp-fighter-compact">
            <div className="compactStat"><span>⏳ Cooldown</span><strong>{getModifiedCharacterStat(fighter, "cooldown")}/{getModifiedCharacterStat(fighter, "maximumCooldown") || 3}</strong></div>
            <div className="compactStat"><span>🔄 Recovery</span><strong>{getModifiedCharacterStat(fighter, "recovery")}</strong></div>
          </div>
        </div>
      </div>
      <PoisonHUD fighter={fighter} />
      {incomingAttack && (
        <div className="local-pvp-one-on-one-defense" role="dialog" aria-live="assertive">
          <strong>⚠ INCOMING ATTACK · {defenseTime}s</strong>
          <h4>{incomingAttack.attackName}</h4>
          {incomingAttack.attackImage && <img className="local-pvp-defense-attack-image" src={incomingAttack.attackImage} alt={incomingAttack.attackName} />}
          <div className="incoming-threats">
            <span className={getDamageThreat(Number(incomingAttack.damage) || 0).className}>DAMAGE: {getDamageThreat(Number(incomingAttack.damage) || 0).label} ({incomingAttack.damage})</span>
            <span className={getSpeedThreat(Number(incomingAttack.speed) || 0).className}>SPEED: {getSpeedThreat(Number(incomingAttack.speed) || 0).label} ({incomingAttack.speed})</span>
          </div>
          <div>
            <button disabled={getModifiedCharacterStat(fighter, "cooldown") <= 0 || defenseTime <= 0} onClick={() => onResolve("defend")}>BLOCK</button>
            <button disabled={defenseTime <= 0} onClick={() => onResolve("evade")}>EVADE</button>
            <button disabled={defenseTime <= 0} onClick={() => onResolve("take-damage")}>TAKE DAMAGE</button>
          </div>
        </div>
      )}
    </section>
  );
}
