import { attackCharacter, evadeAttack, canFighterUseAttack } from "./Health.js";
import { aiChooseStunTargets } from "./AI.js";
import { getModifiedAttackStat, getModifiedCharacterStat } from "./Modifiers.js";

const HARD_MAX_ATTACKS_PER_TURN = 10;
const HARD_ATTACK_TIMEOUT = 10000;
const LOW_HEALTH_THRESHOLD = 0.3;
const DEBUFF_WEIGHTS = {
  defense: 0.85,
  agility: 0.9,
  manaRegen: 1.05,
  recovery: 1.3,
  cooldown: 1.45,
  maximumCooldown: 1.15,
  maximumMana: 0.9,
  maximumHealth: 0.9,
  health: 1.2,
};

function getAverageAttackSpeed(fighter) {
  const attacks = (fighter?.attacks ?? []).filter((attack) =>
    attack && (attack.stunned?.remainingRounds ?? 0) <= 0 &&
    (attack.remainingUses ?? attack.uses ?? 1) > 0
  );
  if (!attacks.length) return 0;

  const total = attacks.reduce(
    (sum, attack) => sum + Math.max(0, getModifiedAttackStat(attack, fighter, "speed")),
    0,
  );
  return total / attacks.length;
}

function getHardEvadeManaCost(attack, attacker, defender) {
  const attackSpeed = Math.max(0, getModifiedAttackStat(attack, attacker, "speed"));
  const agility = Math.max(0, getModifiedCharacterStat(defender, "agility"));
  const cooldown = Math.max(0, getModifiedCharacterStat(defender, "cooldown"));

  // Health.evadeAttack only counts agility while a defensive cooldown charge
  // exists. At zero cooldown, the defender must fund the full attack speed.
  return Math.max(0, attackSpeed - (cooldown > 0 ? agility : 0));
}

function getHardManaReserve(fighter, opponent, attacksUsedThisTurn = 0) {
  const currentMana = Math.max(0, Number(fighter?.mana) || 0);
  const maximumMana = Math.max(0, Number(fighter?.maximumMana ?? currentMana) || 0);
  const maximumHealth = Math.max(1, Number(fighter?.maximumHealth ?? fighter?.health) || 1);
  const healthPercent = Math.max(0, Number(fighter?.health) || 0) / maximumHealth;
  const opponentAverageSpeed = getAverageAttackSpeed(opponent);

  let reserveRatio = 0.15;

  // If a typical incoming move is faster than this fighter's entire mana
  // capacity, preserve a small current-mana reserve but plan to block or
  // accept damage too; mana alone cannot be the defensive plan.
  if (maximumMana > 0 && opponentAverageSpeed > maximumMana) {
    reserveRatio = Math.max(reserveRatio, 0.2);
  }

  if (healthPercent <= LOW_HEALTH_THRESHOLD && attacksUsedThisTurn >= 2) {
    reserveRatio = Math.min(0.6, reserveRatio + 0.2);
  }

  return currentMana * reserveRatio;
}

function getHardDebuffThreat(attack, defender) {
  if (!attack?.debuff || !defender) return { score: 0, significant: false };

  let score = 0;
  let significant = false;

  for (const [stat, rawAmount] of Object.entries(attack.debuff)) {
    const amount = Math.abs(Number(rawAmount) || 0);
    const currentValue = Math.max(0, getModifiedCharacterStat(defender, stat));
    if (!amount || !currentValue) continue;

    const reduction = Math.min(amount, currentValue);
    const ratio = reduction / currentValue;
    const weight = DEBUFF_WEIGHTS[stat] ?? 0.7;

    if (ratio > 0.05) significant = true;
    score += ratio * 28 * weight;
  }

  return { score, significant };
}

function getHardDefensiveThreatProfile(attacker, defender) {
  const attacks = (attacker?.attacks ?? []).filter((move) => move && !move.locked);
  const defense = Math.max(0, getModifiedCharacterStat(defender, "defense"));
  const agility = Math.max(0, getModifiedCharacterStat(defender, "agility"));
  const statGap = Math.abs(defense - agility);
  // A speed/agility-specialist can afford to de-prioritize defense debuffs;
  // a defense-specialist can de-prioritize agility debuffs. Near-neutral
  // fighters must protect both stats.
  const defenseRelevant = statGap <= 5 || defense > agility;
  const agilityRelevant = statGap <= 5 || agility > defense;

  const concerning = attacks.filter((move) => {
    const damage = Math.max(0, getModifiedAttackStat(move, attacker, "damage"));
    const debuff = move.debuff ?? {};
    return damage > 0 ||
      Number(debuff.health) > 0 ||
      Number(debuff.recovery) > 0 ||
      Number(debuff.cooldown) > 0 ||
      (defenseRelevant && Number(debuff.defense) > 0) ||
      (agilityRelevant && Number(debuff.agility) > 0);
  });

  return {
    concerningSlots: concerning.length,
    lowBaseHealth: Math.max(1, Number(defender?.maximumHealth ?? defender?.health) || 1) < 105,
    defenseRelevant,
    agilityRelevant,
  };
}

function isHardDangerousIncomingAttack(attack, attacker, defender, profile) {
  if (!attack || !defender) return false;
  const damage = Math.max(0, getModifiedAttackStat(attack, attacker, "damage"));
  const health = Math.max(1, Number(defender.health) || 1);
  const debuff = attack.debuff ?? {};
  const relevantStatDebuff =
    (profile.defenseRelevant && Number(debuff.defense) > 0) ||
    (profile.agilityRelevant && Number(debuff.agility) > 0);
  return damage >= health * 0.22 ||
    Number(debuff.health) > 0 ||
    Number(debuff.recovery) > 0 ||
    Number(debuff.cooldown) > 0 ||
    relevantStatDebuff;
}

function hardDefendOrEvade(attack, attacker, defender, options = {}, context = {}) {
  // Self-targeted healing does not require a defensive response from the opponent.
  if (attack?.heal?.target === "self") {
    return attackCharacter(attack, attacker, defender, 0, options);
  }
  if (!attack || !attacker || !defender) return null;

  const health = Math.max(0, Number(defender.health) || 0);
  const maximumHealth = Math.max(1, Number(defender.maximumHealth ?? health) || 1);
  const healthPercent = health / maximumHealth;
  const mana = Math.max(0, Number(defender.mana) || 0);
  const cooldown = Math.max(0, getModifiedCharacterStat(defender, "cooldown"));
  const defense = Math.max(0, getModifiedCharacterStat(defender, "defense"));
  const damage = Math.max(0, getModifiedAttackStat(attack, attacker, "damage"));
  const blockedDamage = Math.max(0, damage - defense);
  const damagePercent = health > 0 ? damage / health : 1;
  const debuff = getHardDebuffThreat(attack, defender);
  const profile = getHardDefensiveThreatProfile(attacker, defender);
  const dangerousIncoming = isHardDangerousIncomingAttack(attack, attacker, defender, profile);
  const lowHealthDefense = profile.lowBaseHealth;
  const complexThreatLoadout = profile.concerningSlots > 3;
  const evadeCost = getHardEvadeManaCost(attack, attacker, defender);
  const canEvade = mana >= evadeCost;
  const averageSpeed = getAverageAttackSpeed(attacker);
  // Count the defender's own moves already spent this round. The extra
  // low-health reserve activates only after the bot has used two attacks.
  const attacksAlreadyUsed = Math.max(
    Number(context.attacksUsedThisTurn) || 0,
    Number(defender._hardAttacksUsedLastTurn) || 0,
    (defender.attacks ?? []).filter((move) => move.state === false).length,
  );
  const reserveActionCount = attacksAlreadyUsed;
  const reserve = profile.lowBaseHealth
    ? Math.min(mana, Math.max(50, mana * 0.35))
    : getHardManaReserve(defender, attacker, reserveActionCount);
  const manaAfterEvade = Math.max(0, mana - evadeCost);
  const evadeKeepsReserve = manaAfterEvade >= reserve;
  const fatal = damage >= health && health > 0;
  const blockSurvives = cooldown > 0 && blockedDamage < health;
  const evadeSurvives = canEvade;
  const isCriticalDebuff = debuff.score >= 22 ||
    (attack.debuff && (attack.debuff.recovery || attack.debuff.cooldown));

  let choice = "take-damage";

  // Low-base-health fighters prioritize survival. Manageable loadouts use
  // cooldown for dangerous hits and preserve mana for offense. Larger threat
  // loadouts evade lesser attacks when at least 50 mana remains, saving
  // cooldown charges for dangerous incoming moves.
  if (lowHealthDefense) {
    const manaAfterEvade = Math.max(0, mana - evadeCost);
    const keepsLowHealthReserve = manaAfterEvade >= 50;
    if (fatal) {
      if (canEvade && (keepsLowHealthReserve || !blockSurvives)) {
        choice = "evade";
      } else if (cooldown > 0 && blockSurvives) {
        choice = "defend";
      } else if (canEvade) {
        choice = "evade";
      }
    } else if (complexThreatLoadout) {
      if (canEvade && keepsLowHealthReserve && !dangerousIncoming) {
        choice = "evade";
      } else if (dangerousIncoming && cooldown > 0 && blockedDamage < damage) {
        choice = "defend";
      } else if (canEvade && keepsLowHealthReserve) {
        choice = "evade";
      } else if (dangerousIncoming && cooldown > 0) {
        choice = "defend";
      } else if (canEvade) {
        // If the preferred reserve cannot be maintained, survival takes
        // priority over preserving mana when no cooldown block is available.
        choice = "evade";
      }
    } else {
      if (dangerousIncoming && cooldown > 0 && blockedDamage < damage) {
        choice = "defend";
      } else if (canEvade && keepsLowHealthReserve && damage >= health * 0.3) {
        choice = "evade";
      } else if (cooldown > 0 && blockedDamage < damage && damage >= health * 0.18) {
        choice = "defend";
      } else if (canEvade && damage > 0) {
        choice = "evade";
      }
    }
  }

  if (choice === "take-damage" && fatal) {
    // Survival overrides the reserve. If either defense can prevent the KO,
    // compare the resource cost and choose the option that keeps the fighter alive.
    if (evadeSurvives && !blockSurvives) {
      choice = "evade";
    } else if (blockSurvives && !evadeSurvives) {
      choice = "defend";
    } else if (evadeSurvives && blockSurvives) {
      // Blocking is mana-free. Only prefer evasion when it is needed to stop
      // an ungated significant debuff that a block would still allow through.
      if (debuff.significant && attack.debuffRequiresHit !== true) {
        choice = "evade";
      } else {
        choice = "defend";
      }
    } else if (canEvade) {
      choice = "evade";
    } else if (cooldown > 0 && blockedDamage < damage) {
      choice = "defend";
    }
  } else if (choice === "take-damage" && debuff.significant) {
    if (attack.debuffRequiresHit === true && cooldown > 0) {
      choice = "defend";
    } else if (canEvade && (evadeKeepsReserve || isCriticalDebuff)) {
      choice = "evade";
    } else if (cooldown > 0 && blockedDamage < damage) {
      choice = "defend";
    }
  } else if (choice === "take-damage" && damage > 0) {
    // A light hit (10–20% of current HP) is usually accepted while healthy.
    if (healthPercent > 0.75 && damagePercent <= 0.2) {
      choice = "take-damage";
    } else if (damagePercent >= 0.4) {
      if (cooldown > 0 && blockedDamage <= damage * 0.65) {
        choice = "defend";
      } else if (canEvade && (evadeKeepsReserve || damagePercent >= 0.65)) {
        choice = "evade";
      } else if (cooldown > 0 && blockedDamage < damage) {
        choice = "defend";
      }
    } else if (damagePercent > 0.2) {
      if (cooldown > 0 && blockedDamage <= damage * 0.5) {
        choice = "defend";
      } else if (canEvade && evadeKeepsReserve && blockedDamage > 0) {
        choice = "evade";
      } else if (cooldown > 0 && blockedDamage < damage) {
        choice = "defend";
      }
    } else if (healthPercent <= LOW_HEALTH_THRESHOLD && canEvade && evadeKeepsReserve) {
      choice = "evade";
    }
  }

  // A zero-damage attack may still carry a dangerous cooldown/recovery debuff.
  if (choice === "take-damage" && damage === 0 && debuff.significant) {
    if (canEvade && (evadeKeepsReserve || isCriticalDebuff)) {
      choice = "evade";
    } else if (attack.debuffRequiresHit === true && cooldown > 0) {
      choice = "defend";
    }
  }

  let result;
  if (choice === "defend") {
    result = attackCharacter(attack, attacker, defender, defense, {
      ...options,
      blocked: true,
    });
  } else if (choice === "evade") {
    // Never call evadeAttack with insufficient mana: its failure path spends
    // all remaining mana and still allows the attack to connect.
    result = canEvade
      ? evadeAttack(attack, attacker, defender, options)
      : attackCharacter(attack, attacker, defender, 0, options);
  } else {
    result = attackCharacter(attack, attacker, defender, 0, options);
  }

  if (!result) return null;

  if (choice === "defend") {
    result.defender.cooldown = Math.max(0, cooldown - 1);
  }

  result.action = choice === "take-damage" ? "take damage" : choice;
  result.hardAI = {
    averageIncomingSpeed: averageSpeed,
    evadeManaCost: evadeCost,
    manaReserve: reserve,
    manaAfterEvade,
    debuffThreat: debuff.score,
    lowBaseHealthPolicy: lowHealthDefense,
    concerningAttackSlots: profile.concerningSlots,
    complexThreatLoadout,
  };
  return result;
}

function getOpponentResponse(attack, attacker, defender) {
  const speed = Math.max(0, getModifiedAttackStat(attack, attacker, "speed"));
  const damage = Math.max(0, getModifiedAttackStat(attack, attacker, "damage"));
  const defense = Math.max(0, getModifiedCharacterStat(defender, "defense"));
  const cooldown = Math.max(0, getModifiedCharacterStat(defender, "cooldown"));
  const evadeCost = getHardEvadeManaCost(attack, attacker, defender);
  const canEvade = (Number(defender.mana) || 0) >= evadeCost;

  let evadeChance = canEvade ? 0.28 : 0.04;
  let blockChance = cooldown > 0 ? 0.25 : 0;

  // Faster attacks are harder to evade; low speed relative to agility is easier.
  const agility = Math.max(0, getModifiedCharacterStat(defender, "agility"));
  if (speed > 0) {
    const speedMargin = speed - (cooldown > 0 ? agility : 0);
    if (speedMargin <= 0) evadeChance = Math.min(0.55, evadeChance * 1.35);
    else if (speedMargin >= 25) evadeChance *= 0.65;
  }

  const totalDefenseChance = Math.min(0.7, evadeChance + blockChance);
  const hitChance = 1 - totalDefenseChance;
  const expectedDamage = damage * hitChance +
    Math.max(0, damage - defense) * blockChance;
  return {
    expectedDamage,
    killChance: damage >= (Number(defender.health) || 0) ? hitChance : 0,
  };
}

function getHardAttackUtility(attack, attacker, defender) {
  const damage = Math.max(0, getModifiedAttackStat(attack, attacker, "damage"));
  const cost = Math.max(0, getModifiedAttackStat(attack, attacker, "cost"));
  const response = getOpponentResponse(attack, attacker, defender);
  const debuff = getHardDebuffThreat(attack, defender);
  let utility = response.expectedDamage * 1.8;
  utility += response.killChance * 100;
  utility += debuff.score;

  // Ochaco's bait style rewards attacks that make the opponent choose:
  // evade and spend mana, or block and still suffer the attached debuff.
  // This follows the shared combat rules: successful evasion avoids effects,
  // while ordinary debuffs are applied on block unless hit-gated explicitly.
  if (attack.debuff && attack.debuffRequiresHit !== true && debuff.significant) {
    const defenderMana = Math.max(0, Number(defender.mana) || 0);
    const defenderMaxMana = Math.max(1, Number(defender.maximumMana ?? defenderMana) || 1);
    const manaPressure = 1 - Math.min(1, defenderMana / defenderMaxMana);
    const defensePressure = Math.max(0, Number(defender.cooldown) || 0) > 0 ? 1 : 0.5;
    utility += 7 + manaPressure * 10 + defensePressure * 4;
    if (/ochaco|uraraka/i.test(attacker?.name ?? "")) utility += 5;
  }

  const selfHealAmount = Math.max(0, Number(attack.buff?.health) || 0);
  const selfMissingHealth = Math.max(
    0,
    Number(attacker.maximumHealth ?? attacker.health) - Number(attacker.health || 0),
  );
  utility += Math.min(selfMissingHealth, selfHealAmount) * 1.8;
  if (attack.stun) utility += 12;
  if (attack.poison && defender.poisonImmune !== true) {
    const poisonStacks = Math.max(0, Number(attack.poison.stacks) || 0);
    const poisonDamage = Math.max(0, Number(attack.poison.damagePerStack) || 0);
    const poisonValue = poisonStacks * poisonDamage;
    const existingPoisonDamage = (defender.activePoisonStacks ?? []).reduce(
      (total, stack) => total + Math.max(0, Number(stack?.damage) || 0),
      0,
    );
    const remainingHealth = Math.max(1, Number(defender.health) || 1);
    // Poison is persistent round pressure, but avoid overvaluing stacks that
    // are already likely to finish the opponent before another tick matters.
    const usefulPoisonRatio = Math.max(
      0.2,
      1 - Math.min(0.8, existingPoisonDamage / remainingHealth),
    );
    utility += (16 + poisonValue * 1.8) * usefulPoisonRatio;
    if (/mina ashido/i.test(attacker?.name ?? "")) {
      utility += Math.min(12, poisonStacks * 3);
    }
  }
  if (attack.buff) {
    const defenseBuff = Math.max(0, Number(attack.buff.defense) || 0);
    const agilityBuff = Math.max(0, Number(attack.buff.agility) || 0);
    const healthRatio = Math.max(0, Number(attacker.health) || 0) /
      Math.max(1, Number(attacker.maximumHealth ?? attacker.health) || 1);
    utility += 8 + defenseBuff * 0.45 + agilityBuff * 0.35;
    if (healthRatio <= 0.55) utility += defenseBuff * 0.4;
  }
  if (attack.heal) utility += 10;
  utility -= cost * 0.45;
  if (damage <= 0 && !attack.buff && !attack.debuff && !attack.heal && !attack.stun && !attack.poison) {
    utility -= 100;
  }
  return utility;
}

function chooseHardAttack(attacker, defender, options = {}) {
  if (!attacker || !defender || !Array.isArray(attacker.attacks)) return null;

  const attacksUsedThisTurn = Math.max(0, Number(options.attacksUsedThisTurn) || 0);
  const reserve = getHardManaReserve(attacker, defender, attacksUsedThisTurn);
  const usable = attacker.attacks.filter((attack) =>
    canFighterUseAttack(attacker, attack) &&
    !(attack.heal && !(getModifiedAttackStat(attack, attacker, "damage") > 0))
  );
  if (!usable.length) return null;

  const candidates = usable
    .map((attack) => ({
      attack,
      cost: Math.max(0, getModifiedAttackStat(attack, attacker, "cost")),
      utility: getHardAttackUtility(attack, attacker, defender),
      damage: Math.max(0, getModifiedAttackStat(attack, attacker, "damage")),
    }))
    .sort((a, b) => b.utility - a.utility)
    .slice(0, 8);

  const mana = Math.max(0, Number(attacker.mana) || 0);
  const maximumHealth = Math.max(1, Number(attacker.maximumHealth ?? attacker.health) || 1);
  const criticalHealth = (Number(attacker.health) || 0) / maximumHealth <= LOW_HEALTH_THRESHOLD;
  const survivalReserve = criticalHealth && attacksUsedThisTurn >= 2
    ? Math.max(reserve, mana * 0.35)
    : reserve;

  let best = null;

  // Evaluate one- and two-action sequences. Re-plan after each resolved move
  // using live state, so a dodge, block, buff or knockout invalidates stale plans.
  for (let i = 0; i < candidates.length; i++) {
    const first = candidates[i];
    const firstKills = first.damage >= (Number(defender.health) || 0);
    const firstRemainingMana = mana - first.cost;
    const firstPreservesReserve = firstRemainingMana >= survivalReserve;
    const firstScore = first.utility -
      (!firstPreservesReserve && !firstKills ? 55 : 0);

    if (!best || firstScore > best.score) {
      best = { attack: first.attack, score: firstScore };
    }

    if (firstKills) continue;

    for (let j = 0; j < candidates.length; j++) {
      if (j === i) continue;
      const second = candidates[j];
      const totalCost = first.cost + second.cost;
      if (totalCost > mana) continue;

      const secondResponse = getOpponentResponse(second.attack, attacker, defender);
      const expectedTotalDamage = Math.min(
        Number(defender.health) || 0,
        getOpponentResponse(first.attack, attacker, defender).expectedDamage +
          secondResponse.expectedDamage,
      );
      const sequenceKills = expectedTotalDamage >= (Number(defender.health) || 0);
      const remainingMana = mana - totalCost;
      const preservesReserve = remainingMana >= survivalReserve;
      const comboBonus = first.damage > 0 && second.damage > 0 ? 9 : 0;
      const score = first.utility + second.utility * 0.72 + comboBonus +
        (sequenceKills ? 85 : 0) -
        (!preservesReserve && !sequenceKills ? 65 : 0);

      if (!best || score > best.score) {
        best = { attack: first.attack, score };
      }
    }
  }

  return best?.attack ?? null;
}


const HARD_WORTHWHILE_PLAN_SCORE = 34;

function createHardSavingState() {
  return {
    mode: "normal",
    stalledRounds: 0,
    pressureUsedThisRound: false,
    pendingPressure: null,
  };
}

function getHardResourceSnapshot(fighter) {
  if (!fighter) return null;
  return {
    health: Math.max(0, Number(fighter.health) || 0),
    cooldown: Math.max(0, Number(fighter.cooldown) || 0),
    mana: Math.max(0, Number(fighter.mana) || 0),
    maximumCooldown: Math.max(0, Number(getModifiedCharacterStat(fighter, "maximumCooldown")) || 0),
    recovery: Math.max(0, Number(getModifiedCharacterStat(fighter, "recovery")) || 0),
    manaRegen: Math.max(0, Number(getModifiedCharacterStat(fighter, "manaRegen")) || 0),
  };
}

function getHardSequenceValue(attacker, defender) {
  if (!attacker || !defender) return { score: -Infinity, attack: null, sequenceLength: 0 };
  const mana = Math.max(0, Number(attacker.mana) || 0);
  const candidates = (attacker.attacks ?? [])
    .filter((attack) =>
      canFighterUseAttack(attacker, attack) &&
      !(attack.heal && !(getModifiedAttackStat(attack, attacker, "damage") > 0))
    )
    .map((attack) => ({
      attack,
      cost: Math.max(0, getModifiedAttackStat(attack, attacker, "cost")),
      damage: Math.max(0, getModifiedAttackStat(attack, attacker, "damage")),
      utility: getHardAttackUtility(attack, attacker, defender),
    }))
    .filter((item) => item.cost <= mana)
    .sort((a, b) => b.utility - a.utility)
    .slice(0, 8);

  let best = { score: -Infinity, attack: null, sequenceLength: 0 };
  for (let i = 0; i < candidates.length; i++) {
    const first = candidates[i];
    const firstKills = first.damage >= (Number(defender.health) || 0);
    if (first.utility > best.score) {
      best = { score: first.utility, attack: first.attack, sequenceLength: 1 };
    }
    if (firstKills) continue;

    for (let j = 0; j < candidates.length; j++) {
      if (i === j) continue;
      const second = candidates[j];
      if (first.cost + second.cost > mana) continue;
      const expected = getOpponentResponse(first.attack, attacker, defender).expectedDamage +
        getOpponentResponse(second.attack, attacker, defender).expectedDamage;
      const kills = expected >= (Number(defender.health) || 0);
      const score = first.utility + second.utility * 0.72 +
        (first.damage > 0 && second.damage > 0 ? 9 : 0) + (kills ? 85 : 0);
      if (score > best.score) {
        best = { score, attack: first.attack, sequenceLength: 2 };
      }
    }
  }
  return best;
}

function getHardPressureAttack(attacker, defender) {
  if (!attacker || !defender) return null;
  const regeneration = Math.max(0, getModifiedCharacterStat(attacker, "manaRegen"));
  const pressureWeights = {
    cooldown: 3,
    maximumCooldown: 2.5,
    recovery: 2.4,
    manaRegen: 2,
    maximumMana: 1.2,
  };

  return (attacker.attacks ?? [])
    .filter((attack) => canFighterUseAttack(attacker, attack))
    .map((attack) => {
      const cost = Math.max(0, getModifiedAttackStat(attack, attacker, "cost"));
      if (cost > regeneration) return null;
      let pressure = 0;
      for (const [stat, weight] of Object.entries(pressureWeights)) {
        const amount = Math.abs(Number(attack.debuff?.[stat]) || 0);
        const current = Math.max(0, getModifiedCharacterStat(defender, stat));
        if (amount > 0 && current > 0) pressure += Math.min(amount, current) * weight;
      }
      if (pressure <= 0) return null;
      const damage = Math.max(0, getModifiedAttackStat(attack, attacker, "damage"));
      return { attack, score: pressure + Math.min(damage, 30) * 0.12 - cost * 0.1 };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)[0]?.attack ?? null;
}

function chooseHardTarget(attacker, opponents = []) {
  const living = opponents.filter((opponent) => opponent && opponent.health > 0);
  if (!living.length) return null;
  return living
    .map((target) => {
      const plan = getHardSequenceValue(attacker, target);
      const maxHealth = Math.max(1, Number(target.maximumHealth ?? target.health) || 1);
      const healthRatio = Math.max(0, Number(target.health) || 0) / maxHealth;
      const defense = Math.max(0, getModifiedCharacterStat(target, "defense"));
      const pressure = getHardPressureAttack(attacker, target);
      const pressureValue = pressure
        ? getHardDebuffThreat(pressure, target).score
        : 0;
      const score = plan.score +
        Math.max(0, 12 - defense) * 1.15 +
        (1 - healthRatio) * 18 +
        pressureValue * 0.65;
      return { target, score };
    })
    .sort((a, b) => b.score - a.score)[0].target;
}

function chooseHardTeamTargets(attackers = [], defenders = []) {
  const livingAttackers = attackers.filter((fighter) => fighter && fighter.health > 0);
  const livingDefenders = defenders.filter((fighter) => fighter && fighter.health > 0);
  const assignments = {};
  const projectedDamage = new Map();

  for (const attacker of livingAttackers) {
    const ranked = livingDefenders.map((target) => {
      const plan = getHardSequenceValue(attacker, target);
      const attack = plan.attack;
      const damage = attack
        ? Math.max(0, getModifiedAttackStat(attack, attacker, "damage"))
        : 0;
      const projected = projectedDamage.get(target.id) ?? 0;
      const maxHealth = Math.max(1, Number(target.maximumHealth ?? target.health) || 1);
      const nearlyDefeated = Number(target.health) <= maxHealth * 0.3;
      const canFocusForKo = projected + damage >= Number(target.health);
      const coordination = projected <= 0
        ? 0
        : (nearlyDefeated || canFocusForKo ? 24 : -14);
      return { target, score: plan.score + coordination, damage };
    }).sort((a, b) => b.score - a.score);

    const selected = ranked[0];
    if (!selected) continue;
    assignments[attacker.id] = selected.target.id;
    projectedDamage.set(
      selected.target.id,
      (projectedDamage.get(selected.target.id) ?? 0) + selected.damage,
    );
  }
  return assignments;
}

function getHardSavingDecision(attacker, opponents = [], state = createHardSavingState(), options = {}) {
  if (!attacker || !state) return { mode: "skip", attack: null, target: null };
  if (state.pressureUsedThisRound) {
    return { mode: "skip", attack: null, target: null };
  }

  const target = chooseHardTarget(attacker, opponents);
  if (!target) return { mode: "skip", attack: null, target: null };

  const plan = getHardSequenceValue(attacker, target);
  const lethal = plan.attack &&
    Math.max(0, getModifiedAttackStat(plan.attack, attacker, "damage")) >=
      Math.max(0, Number(target.health) || 0);
  const worthwhile = plan.score >= HARD_WORTHWHILE_PLAN_SCORE &&
    (plan.sequenceLength >= 2 || lethal || plan.score >= HARD_WORTHWHILE_PLAN_SCORE + 18);

  if (state.mode === "recover" && !worthwhile) {
    return { mode: "skip", attack: null, target };
  }

  if (state.mode !== "normal" && worthwhile) {
    state.mode = "normal";
    state.stalledRounds = 0;
    state.pendingPressure = null;
  }

  if (state.mode === "normal" && !worthwhile) {
    state.mode = "pressure";
  }

  if (state.mode === "pressure") {
    state.pendingPressure = {
      targetId: target.id,
      before: getHardResourceSnapshot(target),
    };
    if (!options.deferPressureMark) state.pressureUsedThisRound = true;
    const pressureAttack = getHardPressureAttack(attacker, target);
    return pressureAttack
      ? { mode: "pressure", attack: pressureAttack, target }
      : { mode: "skip", attack: null, target };
  }

  return {
    mode: "normal",
    attack: chooseHardAttack(attacker, target),
    target,
  };
}

function markHardPressureUsed(state) {
  if (state) state.pressureUsedThisRound = true;
}

function recordHardPressureOutcome(state, target) {
  if (!state) return;
  const pending = state.pendingPressure;
  if (pending?.before && target && target.id === pending.targetId) {
    const after = getHardResourceSnapshot(target);
    const before = pending.before;
    const meaningfulProgress =
      before.health - after.health >= 1 ||
      before.cooldown - after.cooldown >= 1 ||
      before.mana - after.mana >= 1 ||
      before.maximumCooldown - after.maximumCooldown >= 1 ||
      before.recovery - after.recovery >= 0.5 ||
      before.manaRegen - after.manaRegen >= 0.5;

    state.stalledRounds = meaningfulProgress ? 0 : (state.stalledRounds ?? 0) + 1;
    if (state.stalledRounds >= 10) state.mode = "recover";
  }
  state.pendingPressure = null;
  state.pressureUsedThisRound = false;
}

function getHardAttackPriority(attacker, defender, options = {}) {
  const remaining = [];
  const seen = new Set();
  let mana = Math.max(0, Number(attacker?.mana) || 0);
  let actionsSelected = Number.isFinite(Number(options.attacksUsedThisTurn))
    ? Math.max(0, Number(options.attacksUsedThisTurn))
    : (attacker?.attacks ?? []).filter((attack) => attack.state === false).length;
  const sorted = (attacker?.attacks ?? [])
    .filter((attack) =>
      canFighterUseAttack(attacker, attack) &&
      !(attack.heal && !(getModifiedAttackStat(attack, attacker, "damage") > 0))
    )
    .map((attack) => ({
      attack,
      cost: Math.max(0, getModifiedAttackStat(attack, attacker, "cost")),
      utility: getHardAttackUtility(attack, attacker, defender),
      damage: Math.max(0, getModifiedAttackStat(attack, attacker, "damage")),
    }))
    .sort((a, b) => b.utility - a.utility);

  for (const item of sorted) {
    const key = item.attack.id ?? item.attack.name;
    if (seen.has(key) || item.cost > mana) continue;
    const canFinish = item.damage >= (Number(defender?.health) || 0);
    const reserve = getHardManaReserve(
      { ...attacker, mana },
      defender,
      actionsSelected,
    );
    if (mana - item.cost < reserve && !canFinish) continue;
    seen.add(key);
    remaining.push(item.attack);
    mana -= item.cost;
    actionsSelected += 1;
  }
  return remaining;
}

function getHardEffectiveHeal(attack, fighter) {
  if (!attack?.heal || !fighter || fighter.health <= 0) return 0;
  const maxHealth = Math.max(1, Number(fighter.maximumHealth ?? fighter.health) || 1);
  const missing = Math.max(0, maxHealth - (Number(fighter.health) || 0));
  const amount = Math.max(0, Number(attack.heal.amount) || 0) +
    Math.max(0, Number(attack.heal.buff?.health) || 0);
  return Math.min(missing, amount);
}

function getHardEffectiveSelfHeal(attack, fighter) {
  if (!attack?.buff || !fighter || fighter.health <= 0) return 0;
  const maxHealth = Math.max(1, Number(fighter.maximumHealth ?? fighter.health) || 1);
  const missing = Math.max(0, maxHealth - (Number(fighter.health) || 0));
  return Math.min(missing, Math.max(0, Number(attack.buff.health) || 0));
}

function chooseHardTeamAction(fighter, teammates, opponents = []) {
  if (!fighter || !Array.isArray(fighter.attacks)) return null;
  const livingOpponents = opponents.filter((opponent) => opponent.health > 0);
  const target = chooseHardTarget(fighter, livingOpponents);
  const attacksUsedThisTurn = fighter.attacks.filter((move) => move.state === false).length;
  const attack = target
    ? chooseHardAttack(fighter, target, { attacksUsedThisTurn })
    : null;
  let bestAction = attack
    ? { attack, healTargetId: null, score: getHardAttackUtility(attack, fighter, target) }
    : { attack: null, healTargetId: null, score: -Infinity };

  for (const healAttack of fighter.attacks.filter((move) =>
    (move.heal || Number(move.buff?.health) > 0) &&
    canFighterUseAttack(fighter, move)
  )) {
    let healValue = 0;
    let healTargetId = null;
    let bestSingleHeal = 0;
    if (!healAttack.heal && Number(healAttack.buff?.health) > 0) {
      healValue = getHardEffectiveSelfHeal(healAttack, fighter);
    } else {
      const possibleTargets = healAttack.heal.target === "all"
        ? teammates.filter((ally) => ally.health > 0)
        : teammates.filter((ally) => ally.id !== fighter.id && ally.health > 0);

      for (const ally of possibleTargets) {
        const effective = getHardEffectiveHeal(healAttack, ally);
        if (effective > 0) {
          healValue += effective;
          if (healAttack.heal.target === "selected" && effective > bestSingleHeal) {
            bestSingleHeal = effective;
            healTargetId = ally.id;
          }
        }
      }
    }

    const score = healValue * 1.8 - getModifiedAttackStat(healAttack, fighter, "cost") * 0.5;
    if (healValue > 0 && score > bestAction.score) {
      bestAction = { attack: healAttack, healTargetId, score };
    }
  }

  return bestAction.attack ? bestAction : null;
}

function createHardAIController({
  getAI,
  getPlayer,
  ai,
  player,
  onShowAttack,
  onResolveAttack,
  onFinish,
  strategyState,
}) {
  const readAI = getAI ?? (() => ai);
  const readPlayer = getPlayer ?? (() => player);
  let currentAttack = null;
  let timer = null;
  let stopped = false;
  let started = false;
  let attacksResolved = 0;

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function isBattleOver() {
    const currentAI = readAI();
    const currentPlayer = readPlayer();
    return !currentAI || !currentPlayer ||
      currentAI.health <= 0 || currentPlayer.health <= 0;
  }

  function finishTurn() {
    if (stopped) return;
    stopped = true;
    clearTimer();
    currentAttack = null;
    onShowAttack(null);
    onFinish(readAI(), readPlayer());
  }

  function advance() {
    if (stopped) return;
    clearTimer();
    currentAttack = null;

    if (isBattleOver() || attacksResolved >= HARD_MAX_ATTACKS_PER_TURN) {
      finishTurn();
      return;
    }

    const attacker = readAI();
    const defender = readPlayer();
    const decision = strategyState
      ? getHardSavingDecision(attacker, [defender], strategyState)
      : { mode: "normal", attack: chooseHardAttack(attacker, defender, { attacksUsedThisTurn: attacksResolved }) };
    const attack = decision.attack;
    const pressureAction = decision.mode === "pressure";

    if (!attack || !canFighterUseAttack(attacker, attack)) {
      finishTurn();
      return;
    }

    currentAttack = attack;
    onShowAttack(attack);

    timer = setTimeout(() => {
      if (stopped || !currentAttack) return;
      const liveAttacker = readAI();
      const liveDefender = readPlayer();
      const liveAttack = liveAttacker?.attacks?.find((candidate) =>
        (candidate.id ?? candidate.name) === (attack.id ?? attack.name)
      );

      timer = null;
      if (!liveAttacker || !liveDefender || !canFighterUseAttack(liveAttacker, liveAttack)) {
        currentAttack = null;
        advance();
        return;
      }

      const selectedAttackIds = aiChooseStunTargets(liveDefender, liveAttack.stun);
      const result = attackCharacter(liveAttack, liveAttacker, liveDefender, 0, {
        selectedAttackIds,
        fighters: [liveAttacker, liveDefender],
      });

      currentAttack = null;
      if (result) {
        attacksResolved += 1;
        onResolveAttack(liveAttack, liveAttacker, liveDefender, result);
      }

      if (isBattleOver() || pressureAction) {
        finishTurn();
        return;
      }
      advance();
    }, HARD_ATTACK_TIMEOUT);
  }

  function start() {
    if (started || stopped) return;
    started = true;
    advance();
  }

  function respondToDefense() {
    if (stopped || !currentAttack) return false;
    // The player's defense handler already resolved this incoming attack.
    attacksResolved += 1;
    advance();
    return true;
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimer();
    currentAttack = null;
  }

  return {
    start,
    advance,
    respondToDefense,
    stop,
    getCurrentAttack: () => currentAttack,
  };
}

export {
  HARD_MAX_ATTACKS_PER_TURN,
  getAverageAttackSpeed,
  getHardEvadeManaCost,
  getHardManaReserve,
  getHardDebuffThreat,
  getHardDefensiveThreatProfile,
  isHardDangerousIncomingAttack,
  hardDefendOrEvade,
  getHardAttackUtility,
  chooseHardAttack,
  getHardAttackPriority,
  chooseHardTeamAction,
  createHardSavingState,
  getHardSavingDecision,
  getHardResourceSnapshot,
  recordHardPressureOutcome,
  markHardPressureUsed,
  chooseHardTarget,
  chooseHardTeamTargets,
  createHardAIController,
};
