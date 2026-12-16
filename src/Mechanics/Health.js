import React from "react";
import {
  getModifiedAttackStat,
  getModifiedCharacterStat,
  activateSelfModifiers,
} from "./Modifiers.js";

function resolveCombo(ATK, attacker, defender, defense = 0, options = {}) {
  const combo = ATK?.combo;
  const hitCount = Math.max(1, Math.floor(Number(combo?.hits) || 1));
  if (!combo || hitCount <= 1) {
    const damage = Math.max(0, Number(ATK?.damage) || 0);
    const dealt = options.evaded || !defender || defender.health <= 0
      ? 0
      : Math.min(defender.health, Math.max(0, damage - (options.ignoreDefense ? 0 : defense)));
    if (dealt > 0) defender.health = Math.max(0, defender.health - dealt);
    return { damageReceived: dealt, comboHits: dealt > 0 ? 1 : 0, manaRestored: 0 };
  }

  // Divide the effective (possibly buff-modified) total damage across the configured strikes.
  const perHit = Math.max(0, Number(getModifiedAttackStat(ATK, attacker, "damage")) || 0) / hitCount;
  let damageReceived = 0;
  let comboHits = 0;
  const canConnect = !options.evaded && !options.blocked && defender?.health > 0;
  for (let hit = 0; hit < hitCount && defender?.health > 0 && !options.evaded && !options.blocked; hit += 1) {
    const damage = Math.max(0, perHit - (options.ignoreDefense ? 0 : Number(defense) || 0));
    const dealt = Math.min(defender.health, damage);
    defender.health = Math.max(0, defender.health - dealt);
    damageReceived += dealt;
    if (dealt > 0 || perHit === 0) comboHits += 1;
  }

  const refundMultiplier = Math.max(0, Number(ATK.manaRefundPerHitMultiplier) || 0);
  const refundPerHit = refundMultiplier > 0
    ? Math.max(0, Number(getModifiedAttackStat(ATK, attacker, "cost")) || 0) * refundMultiplier
    : 0;
  const manaRestored = canConnect && comboHits > 0 && refundPerHit > 0
    ? Math.min(
        Math.max(0, Number(attacker.maximumMana ?? attacker.mana) - Number(attacker.mana)),
        refundPerHit * comboHits,
      )
    : 0;
  if (manaRestored > 0) attacker.mana += manaRestored;
  return { damageReceived, comboHits, manaRestored };
}

function attackCharacter(ATK, attacker, defender, defense = 0, options = {}) {
//   if (!ATK || !attacker || !defender) {
//     return null;
//   }

//   if (attacker.mana < ATK.cost) {
//     console.log("Not enough mana!");
//     return null;
//   }

//   if (ATK.state !== true) {
//     console.log("Attack already used!");
//     return null;
//   }

//   // Pay the mana cost once.
//   attacker.mana -= ATK.cost;

//   // Apply a buff instead of dealing damage.
//   if (ATK.buff) {
//     if (ATK.buff.defense) {
//       attacker.defense = {
//         ...attacker.defense,
//         amount: attacker.defense.amount + ATK.buff.defense,
//       };
//     }

//     ATK.state = false;

//     return {
//       attacker,
//       defender,
//       damageReceived: 0,
//       action: "buff",
//     };
//   }

//   // Calculate and apply normal attack damage.
//   const damageReceived = Math.max(0, ATK.damage - defense);

//   currentHealth(ATK, defender, defense);

//   ATK.state = false;

//   return {
//     attacker,
//     defender,
//     damageReceived,
//   };
// }

// function currentHealth(ATK, character, defense = 0) {
//   if (ATK.state == true && ATK.damage > 0 && character.health > 0) {
//     let damage = ATK.damage - defense;

//     if (damage < 0) {
//       damage = 0;
//     }

//     character.health = character.health - damage;

//     if (character.health <= 0) {
//       character.health = 0;
//       console.log("Game over");
//     }
//   }
// }

// function evadeAttack(ATK, attacker, defender) {
//   if (!ATK || !attacker || !defender || ATK.state !== true) {
//     return null;
//   }

//   if (attacker.mana < ATK.cost) {
//     console.log("Not enough attacker mana!");
//     return null;
//   }

//   // Pay the attacker's mana cost.
//   attacker.mana -= ATK.cost;

//   // Calculate the agility needed to evade.
//   const agilityNeeded = Math.max(0, ATK.speed - defender.agility);

//   let evaded = false;
//   let manaSpent = 0;

//   if (agilityNeeded === 0) {
//     evaded = true;
//   } else if (defender.mana >= agilityNeeded) {
//     defender.mana -= agilityNeeded;
//     manaSpent = agilityNeeded;
//     evaded = true;
//   } else {
//     // Spend all remaining mana, but the evade fails.
//     manaSpent = defender.mana;
//     defender.mana = 0;

//     currentHealth(ATK, defender);
//   }

//   // Prevent this attack from being resolved a second time.
//   ATK.state = false;

//   console.log("Evade successful:", evaded);
//   console.log("Mana spent on evasion:", manaSpent);

//   return {
//     attacker: attacker,
//     defender: defender,
//     evaded: evaded,
//     manaSpent: manaSpent,
//     damageReceived: evaded ? 0 : ATK.damage,
//   };
// }

// export { attackCharacter, currentHealth, evadeAttack };

// Persistent poison is stored as individual stacks so every application can
// produce its own damage event, animation and combo hit.
function applyPoison(poison, attacker, defender) {
  if (!poison || !defender || defender.health <= 0 || defender.poisonImmune === true) return [];
  const count = Math.max(0, Math.floor(Number(poison.stacks) || 0));
  const damage = Math.max(0, Number(poison.damagePerStack) || 0);
  const hasCustomDuration = Number.isFinite(Number(poison.durationTurns)) &&
    Number(poison.durationTurns) > 0;
  const durationTurns = hasCustomDuration
    ? Math.max(1, Math.floor(Number(poison.durationTurns)))
    : null;
  if (!count || !damage) return [];
  defender.activePoisonStacks ??= [];
  const added = Array.from({ length: count }, (_, index) => ({
    id: `poison-${Date.now()}-${Math.random()}-${index}`,
    damage,
    ...(durationTurns ? { durationTurns, remainingTurns: durationTurns } : {}),
    source: attacker?.name ?? "Unknown",
  }));
  defender.activePoisonStacks.push(...added);
  return added;
}

function cleanseStatusEffects(character, cleanse = {}, fighters = []) {
  if (!character) return { poisonRemoved: 0, debuffsRemoved: 0 };
  let poisonRemoved = 0;
  if (cleanse.poison || cleanse.debuffs || cleanse.all) {
    poisonRemoved = character.activePoisonStacks?.length ?? 0;
    character.activePoisonStacks = [];
  }

  let debuffsRemoved = 0;
  if (cleanse.debuffs || cleanse.all) {
    // Temporary debuffs are stored on the attack that applied them, which
    // may belong to the opponent. Search every participating fighter.
    const allFighters = [...new Map(
      [...fighters, character].filter(Boolean).map((fighter) => [fighter.id, fighter]),
    ).values()];
    allFighters.forEach((owner) => {
      (owner.attacks ?? []).forEach((attack) => {
        const effects = attack.activeEffects ?? [];
        const matching = effects.filter((effect) => effect.targetId === character.id);
        matching.forEach(({ effects: applied }) => {
          applyEffects(applied, character, -1);
          debuffsRemoved += 1;
        });
        attack.activeEffects = effects.filter((effect) => effect.targetId !== character.id);
      });
    });
  }
  return { poisonRemoved, debuffsRemoved };
}

function getPoisonTickEvents(character) {
  if (!character || character.health <= 0 || character.poisonImmune === true) return [];
  const stacks = Array.isArray(character.activePoisonStacks) ? character.activePoisonStacks : [];
  let remainingHealth = Math.max(0, Number(character.health) || 0);
  const outcomes = [];
  stacks.forEach((stack, index) => {
    if (remainingHealth <= 0) return;
    const requestedDamage = Math.max(0, Number(stack.damage) || 0);
    const damage = Math.min(requestedDamage, remainingHealth);
    if (!damage) return;
    remainingHealth -= damage;
    outcomes.push({
      damage,
      stackIndex: index + 1,
      totalStacks: stacks.length,
      source: stack.source,
      remainingTurns: Math.max(1, Number(stack.remainingTurns ?? stack.durationTurns) || 1),
    });
  });
  return outcomes;
}

function tickPoison(character, onStackDamage) {
  if (!character || character.health <= 0) return [];
  if (character.poisonImmune === true) {
    character.activePoisonStacks = [];
    return [];
  }

  const stacks = Array.isArray(character.activePoisonStacks) ? character.activePoisonStacks : [];
  const outcomes = getPoisonTickEvents(character);
  outcomes.forEach((event) => {
    const damage = Math.min(event.damage, Math.max(0, Number(character.health) || 0));
    if (!damage) return;
    character.health = Math.max(0, character.health - damage);
    event.damage = damage;
    onStackDamage?.(event);
  });

  // Timed stacks decrement independently. Untimed legacy stacks keep their
  // original behavior: all deal damage each turn, while one stack expires per tick.
  let removedLegacyStack = false;
  character.activePoisonStacks = stacks.flatMap((stack) => {
    const hasCustomDuration =
      Number.isFinite(Number(stack.remainingTurns)) ||
      Number.isFinite(Number(stack.durationTurns));

    if (hasCustomDuration) {
      const remainingTurns = Math.max(
        0,
        Number(stack.remainingTurns ?? stack.durationTurns) - 1,
      );
      return remainingTurns > 0 && character.health > 0
        ? [{ ...stack, remainingTurns }]
        : [];
    }

    if (outcomes.length > 0 && !removedLegacyStack) {
      removedLegacyStack = true;
      return [];
    }
    return character.health > 0 ? [stack] : [];
  });

  return outcomes;
}

function applyEffects(effects, character, direction = 1) {
  const applied = {};

  if (!effects || !character) return applied;

  const stats = [
    "maximumHealth",
    "maximumMana",
    "manaRegen",
    "health",
    "mana",
    "defense",
    "agility",
    "cooldown",
    "maximumCooldown",
    "recovery",
  ];

  stats.forEach((stat) => {
    const amount = effects[stat];

    if (typeof amount !== "number" || amount === 0) return;

    const change = amount * direction;

    // Increase or decrease the maximum health capacity.
    if (stat === "maximumHealth") {
      const previous = character.maximumHealth ?? character.health ?? 1;
      const next = Math.max(1, previous + change);

      character.maximumHealth = next;

      // Current health cannot exceed the new maximum.
      character.health = Math.min(character.health, next);

      applied.maximumHealth = next - previous;
    }

    // Increase or decrease the maximum mana capacity.
    else if (stat === "maximumMana") {
      const previous = character.maximumMana ?? character.mana ?? 1;
      const next = Math.max(1, previous + change);

      character.maximumMana = next;

      // Current mana cannot exceed the new maximum.
      character.mana = Math.min(character.mana, next);

      applied.maximumMana = next - previous;
    }

    // Mana regeneration can increase or decrease, but never go below zero.
    else if (stat === "manaRegen") {
      const previous = character.manaRegen ?? 0;
      const next = Math.max(0, previous + change);

      character.manaRegen = next;
      applied.manaRegen = next - previous;
    }

    // Existing health behavior.
    else if (stat === "health") {
      const previous = character.health;
      const maximum = character.maximumHealth ?? previous;

      character.health = Math.max(0, Math.min(maximum, previous + change));

      applied.health = character.health - previous;
    }

    // Existing mana behavior.
    else if (stat === "mana") {
      const previous = character.mana;
      const maximum = character.maximumMana ?? previous;

      character.mana = Math.max(0, Math.min(maximum, previous + change));

      applied.mana = character.mana - previous;
    }

    // Existing defense behavior.
    else if (stat === "defense") {
      const previous =
        typeof character.defense === "number"
          ? character.defense
          : (character.defense?.amount ?? 0);

      const next = Math.max(0, previous + change);

      if (typeof character.defense === "number") {
        character.defense = next;
      } else {
        character.defense = {
          ...character.defense,
          amount: next,
        };
      }

      applied.defense = next - previous;
    }

    // Existing behavior for agility, cooldown, and recovery.
    else {
      const previous = character[stat] ?? 0;
      const next = Math.max(0, previous + change);

      character[stat] = next;
      applied[stat] = next - previous;
    }
  });

  return applied;
}

const SUPPORTED_BUFF_STATS = [
  "maximumHealth", "maximumMana", "manaRegen", "health", "mana",
  "defense", "agility", "cooldown", "maximumCooldown", "recovery",
];

function startRegenerationEffect(character, regeneration) {
  if (!character || character.health <= 0 || !regeneration) return 0;

  const amount = Math.max(0, Number(regeneration.amount) || 0);
  const duration = Math.max(1, Math.floor(Number(regeneration.duration) || 1));
  if (!amount) return 0;

  // The first regeneration tick happens immediately on activation.
  const previousHealth = character.health;
  applyEffects({ health: amount }, character);
  const healed = character.health - previousHealth;

  character.activeRegenerationEffects ??= [];
  if (duration > 1) {
    character.activeRegenerationEffects.push({
      id: regeneration.id || "creation-rebirth",
      amount,
      remainingTicks: duration - 1,
      onExpireDebuff: { ...(regeneration.onExpireDebuff ?? {}) },
    });
  } else if (Object.keys(regeneration.onExpireDebuff ?? {}).length) {
    applyEffects(regeneration.onExpireDebuff, character, -1);
  }

  return healed;
}

function tickRegenerationEffects(character) {
  if (!character) return [];
  if (character.health <= 0) {
    // Being knocked out cancels the effect without triggering its expiration debuff.
    character.activeRegenerationEffects = [];
    return [];
  }

  const outcomes = [];
  const active = Array.isArray(character.activeRegenerationEffects)
    ? character.activeRegenerationEffects
    : [];

  character.activeRegenerationEffects = active.flatMap((effect) => {
    if (character.health <= 0) return [];

    const previousHealth = character.health;
    applyEffects({ health: Math.max(0, Number(effect.amount) || 0) }, character);
    const healed = character.health - previousHealth;
    const remainingTicks = Math.max(0, Number(effect.remainingTicks) || 0) - 1;

    if (remainingTicks <= 0) {
      const debuff = effect.onExpireDebuff ?? {};
      const debuffsApplied = Object.keys(debuff).length
        ? applyEffects(debuff, character, -1)
        : {};
      outcomes.push({ id: effect.id, healed, expired: true, debuffsApplied });
      return [];
    }

    outcomes.push({ id: effect.id, healed, expired: false, debuffsApplied: {} });
    return [{ ...effect, remainingTicks }];
  });

  return outcomes;
}

function applyHeal(attack, recipient, options = {}) {
  const heal = attack?.heal;

  if (!heal || !recipient || recipient.health <= 0) {
    return { healed: 0, buffsApplied: {}, regenerationHealed: 0 };
  }

  const previousHealth = recipient.health;
  applyEffects({ health: Math.max(0, Number(heal.amount) || 0) }, recipient);

  // A healing attack can also grant buffs from either its own buff property
  // or heal.buff. Every supported character stat uses the shared effect logic.
  const combinedBuffs = { ...(heal.buff ?? {}), ...(attack.buff ?? {}) };
  const immediateEffects = {};
  const temporaryEffects = {};
  const immediateStats = ["health", "mana", "cooldown"];

  Object.entries(combinedBuffs).forEach(([stat, amount]) => {
    if (!SUPPORTED_BUFF_STATS.includes(stat) || typeof amount !== "number" || amount === 0) return;
    if (immediateStats.includes(stat)) immediateEffects[stat] = amount;
    else temporaryEffects[stat] = amount;
  });

  const immediateBuffsApplied = applyEffects(immediateEffects, recipient);
  const temporaryBuffsApplied = applyEffects(temporaryEffects, recipient);
  const buffsApplied = { ...immediateBuffsApplied, ...temporaryBuffsApplied };
  recordTemporaryEffects(attack, recipient, temporaryBuffsApplied);

  const regenerationHealed = attack.regeneration
    ? startRegenerationEffect(recipient, attack.regeneration)
    : 0;
  const cleanseResult = attack.cleanse
    ? cleanseStatusEffects(recipient, attack.cleanse, options.fighters ?? [recipient])
    : null;

  return {
    healed: recipient.health - previousHealth - regenerationHealed,
    buffsApplied,
    regenerationHealed,
    cleanseResult,
  };
}

function getEligibleStunTargets(defender) {
  if (!Array.isArray(defender?.attacks)) return [];

  return defender.attacks.filter(
    (attack) => attack && (attack.stunned?.remainingRounds ?? 0) <= 0,
  );
}

function canApplyStun(stun, defender) {
  if (!stun || !defender) return false;

  return getEligibleStunTargets(defender).length > 0;
}

function applyStun(stun, attacker, defender, options = {}) {
  if (!canApplyStun(stun, defender)) return [];

  const { selectedAttackIds = [], fighters = [attacker, defender] } = options;

  const eligibleAttacks = getEligibleStunTargets(defender);

  let selectedAttacks = [];

  if (stun.type === "all") {
    selectedAttacks = eligibleAttacks;
  } else if (stun.type === "random") {
    const shuffled = [...eligibleAttacks].sort(() => Math.random() - 0.5);

    selectedAttacks = shuffled.slice(0, Math.max(1, Number(stun.amount) || 1));
  } else if (stun.type === "selected") {
    selectedAttacks = eligibleAttacks
      .filter((attack) => selectedAttackIds.includes(attack.id ?? attack.name))
      .slice(0, Math.max(1, Number(stun.amount) || 1));
  }

  const duration = Math.max(1, Number(stun.duration) || 1) + 1;
  const stunnedNames = [];

  selectedAttacks.forEach((attack) => {
    // Remove temporary effects that originated from this attack.
    (attack.activeEffects ?? []).forEach(({ targetId, effects }) => {
      const affectedFighter = fighters.find(
        (fighter) => fighter?.id === targetId,
      );

      if (affectedFighter) {
        applyEffects(effects, affectedFighter, -1);
      }
    });

    // Clear the source attack's temporary-effect records.
    attack.activeEffects = [];

    // Remove self-modifiers created by the stunned attack.
    const modifierId = attack.modifierId || attack.id || attack.name;

    defender.activeModifiers = (defender.activeModifiers ?? []).filter(
      (modifier) =>
        modifier.id !== modifierId &&
        modifier.sourceAttackId !== attack.id &&
        modifier.sourceAttackName !== attack.name,
    );

    // Apply an independent stun timer to this attack.
    attack.stunned = {
      remainingRounds: duration,
    };

    stunnedNames.push(attack.name);
  });

  return stunnedNames;
}

function getOverdriveStage(fighter) {
  const config = fighter?.overdrive;
  if (!config?.enabled) return null;
  const maximum = Math.max(1, Number(fighter.maximumHealth ?? fighter.health) || 1);
  const healthPercent = (Math.max(0, Number(fighter.health) || 0) / maximum) * 100;
  return [...(config.stages ?? [])]
    .sort((a, b) => Number(a.healthPercent) - Number(b.healthPercent))
    .find((stage) => healthPercent <= Number(stage.healthPercent)) ?? null;
}

function canUseAttack(attack) {
  if (!attack || attack.state !== true) return false;

  const remainingUses = attack.remainingUses ?? attack.uses;
  if (Number.isInteger(attack.uses) && remainingUses <= 0) return false;

  const cooldownRemaining = Math.max(0, Number(attack.cooldownRemaining) || 0);
  // A move remains locked for the entire round in which it was activated,
  // even if another code path accidentally clears the visible counter.
  if (cooldownRemaining > 0 || attack.cooldownStartedThisRound === true) {
    return false;
  }

  if ((attack.stunned?.remainingRounds ?? 0) > 0) return false;
  return true;
}

// Shared eligibility check for CPU and player-controlled fighters.
// Includes temporary stat modifiers, limited uses, turn cooldowns, stun,
// mana cost and sacrifice-health requirements.
function canFighterUseAttack(fighter, attack) {
  if (!fighter || !canUseAttack(attack)) return false;
  const cost = getModifiedAttackStat(attack, fighter, "cost");
  const sacrificeHealth = Math.max(0, Number(attack.sacrifice?.health) || 0);
  return Number(fighter.mana) >= cost && Number(fighter.health) > sacrificeHealth;
}

function consumeAttack(attack) {
  // Reduce remaining uses when the attack has a uses limit.
  if (Number.isInteger(attack.uses)) {
    attack.remainingUses = Math.max(
      0,
      (attack.remainingUses ?? attack.uses) - 1,
    );
  }

  // Start the configured turn cooldown. Never shorten an existing lock.
  const turnCooldown = Math.max(0, Number(attack.turnCooldown) || 0);
  if (turnCooldown > 0) {
    attack.cooldownRemaining = Math.max(
      Math.max(0, Number(attack.cooldownRemaining) || 0),
      turnCooldown,
    );
    attack.cooldownStartedThisRound = true;
  }

  // Mark the attack as used for this round.
  attack.state = false;
}

function recordTemporaryEffects(attack, target, effects) {
  if (
    !attack ||
    !target ||
    !target.id ||
    !effects ||
    Number(attack.turnCooldown) <= 0
  ) {
    return;
  }

  const appliedEffects = Object.fromEntries(
    Object.entries(effects).filter(
      ([stat, amount]) => stat !== "health" && stat !== "mana" && amount !== 0,
    ),
  );

  if (Object.keys(appliedEffects).length === 0) return;

  attack.activeEffects ??= [];

  attack.activeEffects.push({
    targetId: target.id,
    effects: appliedEffects,
  });
}

function applyReactivePassives(defender, attacker, context = {}) {
  if (!defender || !attacker || defender.health <= 0 || attacker.health <= 0) return [];

  const appliedStacks = [];
  Object.values(defender.passives ?? {}).forEach((passive) => {
    if (
      !passive?.enabled ||
      passive.type !== "reactive-poison" ||
      passive.trigger?.event !== "when-attacked"
    ) return;

    if (context.blocked && passive.trigger.includeBlocked === false) return;
    if (context.failedEvade && passive.trigger.includeFailedEvade === false) return;

    const requiredSourceId = passive.activeWhile?.sourceAttackId;
    const transformationIsActive = !requiredSourceId ||
      (defender.activeModifiers ?? []).some((modifier) =>
        modifier.sourceAttackId === requiredSourceId || modifier.id === requiredSourceId
      );
    if (!transformationIsActive) return;

    appliedStacks.push(...applyPoison(passive.poison, defender, attacker));
  });
  return appliedStacks;
}

function attackCharacter(ATK, attacker, defender, defense = 0, options = {}) {
  if (!ATK || !attacker || !defender) return null;

  const attackCost = getModifiedAttackStat(ATK, attacker, "cost");

  if (attacker.mana < attackCost) {
    console.log("Not enough mana!");
    return null;
  }

  if (!canUseAttack(ATK)) {
    console.log("Attack is unavailable!");
    return null;
  }

  // Self-targeted healing skills (such as Creation Rebirth) resolve without an enemy target.
  if (ATK.heal?.target === "self") {
    const sacrificeHealth = Math.max(0, Number(ATK.sacrifice?.health) || 0);
    if (attacker.health <= sacrificeHealth) return null;
    attacker.mana -= attackCost ?? 0;
    attacker.health -= sacrificeHealth;
    const healing = applyHeal(ATK, attacker);
    consumeAttack(ATK);
    return {
      attacker,
      defender,
      damageReceived: 0,
      buffsApplied: healing.buffsApplied,
      debuffsApplied: {},
      healingReceived: healing.healed + healing.regenerationHealed,
      action: "heal",
    };
  }

  // Overdrive is opt-in and only available after reaching a configured health threshold.
  const overdriveStage = options.overdriveActivated && ATK.overdrive
    ? getOverdriveStage(attacker)
    : null;
  const sacrificeHealth = overdriveStage
    ? Math.max(0, Number(overdriveStage.healthCost) || 0)
    : Math.max(0, Number(ATK.sacrifice?.health) || 0);

  // Prevent the attack from knocking out its own user.
  if (attacker.health <= sacrificeHealth) {
    console.log("Not enough health to use this sacrifice attack!");
    return null;
  }

  const blocked = options.blocked === true;

  // Pay both costs when the attack is activated.
  attacker.mana -= attackCost ?? 0;
  attacker.health -= sacrificeHealth;

  // A conditional buff only activates when the attack isn't blocked.
  const buffNotAppliedReason =
    ATK.buffRequiresHit && blocked ? "blocked" : null;

  const buffsApplied = buffNotAppliedReason
    ? {}
    : applyEffects(ATK.buff, attacker);

  recordTemporaryEffects(ATK, attacker, buffsApplied);
  activateSelfModifiers(attacker, ATK);

  // Resolve the physical strike first so its damage is independent from
  // any health-draining debuff attached to the same attack.
  let damageReceived = 0;
  const attackDamage = getModifiedAttackStat(ATK, attacker, "damage") +
    (overdriveStage ? Math.max(0, Number(overdriveStage.damageBonus) || 0) : 0);

  let comboResolution = { damageReceived: 0, comboHits: 0, manaRestored: 0 };
  if (attackDamage > 0 && defender.health > 0) {
    if (ATK.combo?.hits > 1) {
      comboResolution = resolveCombo(ATK, attacker, defender, defense, { blocked });
      damageReceived = comboResolution.damageReceived;
    } else {
      damageReceived = Math.max(0, attackDamage - defense);
      defender.health = Math.max(0, defender.health - damageReceived);
    }
  }

  // Apply the debuff as a separate follow-up effect after physical damage.
  // By default, debuffs can still affect a defender who blocks.
  // Set debuffRequiresHit to make the debuff require a successful hit.
  const debuffNotAppliedReason =
    ATK.debuffRequiresHit && blocked ? "blocked" : null;

  const debuffsApplied = debuffNotAppliedReason
    ? {}
    : applyEffects(ATK.debuff, defender, -1);
  recordTemporaryEffects(ATK, defender, debuffsApplied);

  // Poison is independent from ordinary debuffs and ignores defense.
  const poisonNotAppliedReason = ATK.poisonRequiresHit && blocked ? "blocked" : null;
  const poisonApplied = poisonNotAppliedReason ? [] : applyPoison(ATK.poison, attacker, defender);
  const passivePoisonApplied = applyReactivePassives(defender, attacker, { blocked });

  // A cleanse without an explicit target is self-directed. This prevents
  // support moves from accidentally removing the opponent's poison stacks.
  // Explicit "opponent" targeting remains available for intentional enemy cleanses.
  let cleanseResult = null;
  if (ATK.cleanse) {
    const target = ATK.cleanse.target === "opponent"
      ? defender
      : ATK.cleanse.target === "self" || !ATK.cleanse.target
        ? attacker
        : (options.cleanseTarget ?? defender);
    cleanseResult = cleanseStatusEffects(
      target,
      ATK.cleanse,
      options.fighters ?? [attacker, defender],
    );
  }

  // Apply stun unless the attack requires a successful hit
  // and the defender successfully blocked it.
  const stunNotAppliedReason =
    ATK.stunRequiresHit && blocked ? "blocked" : null;

  const stunnedAttacks = stunNotAppliedReason
    ? []
    : applyStun(ATK.stun, attacker, defender, {
        selectedAttackIds: options.selectedAttackIds ?? [],
        fighters: options.fighters ?? [attacker, defender],
      });

  consumeAttack(ATK);

  if (defender.health <= 0) console.log("Game over");

  return {
    attacker,
    defender,
    damageReceived,
    comboHits: comboResolution.comboHits,
    manaRestored: comboResolution.manaRestored,
    buffsApplied,
    debuffsApplied,
    buffNotAppliedReason,
    debuffNotAppliedReason,
    stunnedAttacks,
    poisonApplied: [...poisonApplied, ...passivePoisonApplied],
    passivePoisonApplied,
    poisonNotAppliedReason,
    cleanseResult,
    stunNotAppliedReason,
    sacrificePaid: sacrificeHealth,
    overdriveStage: overdriveStage ?? null,
    overdriveBonus: overdriveStage ? {
      damage: Math.max(0, Number(overdriveStage.damageBonus) || 0),
      speed: Math.max(0, Number(overdriveStage.speedBonus) || 0),
    } : null,
    action: ATK.buff || ATK.debuff || ATK.stun ? "effect" : "attack",
  };
}

function currentHealth(ATK, character, defense = 0) {
  if (
    ATK &&
    ATK.state === true &&
    ATK.damage > 0 &&
    character &&
    character.health > 0
  ) {
    const damage = Math.max(0, ATK.damage - defense);

    character.health = Math.max(0, character.health - damage);

    if (character.health <= 0) {
      console.log("Game over");
    }
  }
}

function evadeAttack(ATK, attacker, defender, options = {}) {
  if (!ATK || !attacker || !defender || !canUseAttack(ATK)) {
    return null;
  }

  const attackCost = getModifiedAttackStat(ATK, attacker, "cost");
  const overdriveStage = options.overdriveActivated && ATK.overdrive
    ? getOverdriveStage(attacker)
    : null;
  const attackSpeed = getModifiedAttackStat(ATK, attacker, "speed") +
    (overdriveStage ? Math.max(0, Number(overdriveStage.speedBonus) || 0) : 0);
  const attackDamage = getModifiedAttackStat(ATK, attacker, "damage") +
    (overdriveStage ? Math.max(0, Number(overdriveStage.damageBonus) || 0) : 0);

  const attackerMana = Number(attacker.mana) || 0;
  const defenderMana = Number(defender.mana) || 0;

  const defenderAgility = getModifiedCharacterStat(defender, "agility");
  const defenderCooldown = getModifiedCharacterStat(defender, "cooldown");

  if (attackerMana < attackCost) {
    console.log("Not enough attacker mana!");
    return null;
  }

  // The same optional Overdrive stage is resolved for direct hits and evasion outcomes.
  const sacrificeHealth = overdriveStage
    ? Math.max(0, Number(overdriveStage.healthCost) || 0)
    : Math.max(0, Number(ATK.sacrifice?.health) || 0);

  // Prevent the attacker from knocking themselves out.
  if (attacker.health <= sacrificeHealth) {
    console.log("Not enough health to use this sacrifice attack!");
    return null;
  }

  // Pay both costs when the attack is activated.
  attacker.mana = attackerMana - attackCost;
  attacker.health -= sacrificeHealth;

  const hasCooldown = defenderCooldown > 0;

  if (hasCooldown) {
    defender.cooldown = defenderCooldown - 1;
  }

  const usableAgility = hasCooldown ? defenderAgility : 0;
  const manaNeeded = Math.max(0, attackSpeed - usableAgility);
  const manaSpent = Math.min(defenderMana, manaNeeded);

  defender.mana = defenderMana - manaSpent;

  const evaded = usableAgility + manaSpent >= attackSpeed;

  // Conditional buffs only activate if the attack connects.
  const buffNotAppliedReason = ATK.buffRequiresHit && evaded ? "evaded" : null;

  const buffsApplied = buffNotAppliedReason
    ? {}
    : applyEffects(ATK.buff, attacker);

  recordTemporaryEffects(ATK, attacker, buffsApplied);
  activateSelfModifiers(attacker, ATK);

  // An evaded attack cannot apply debuffs.
  // A successful evade prevents debuffs.
  const debuffNotAppliedReason = evaded ? "evaded" : null;

  const debuffsApplied = evaded ? {} : applyEffects(ATK.debuff, defender, -1);
  recordTemporaryEffects(ATK, defender, debuffsApplied);

  let damageReceived = 0;

  let comboResolution = { damageReceived: 0, comboHits: 0, manaRestored: 0 };
  if (!evaded && attackDamage > 0 && defender.health > 0) {
    if (ATK.combo?.hits > 1) {
      comboResolution = resolveCombo(ATK, attacker, defender, 0, { evaded, ignoreDefense: true });
      damageReceived = comboResolution.damageReceived;
    } else {
      damageReceived = attackDamage;
      defender.health = Math.max(0, defender.health - damageReceived);
    }
  }

  // Poison and cleanses resolve only when the attack connects.
  const poisonApplied = evaded ? [] : applyPoison(ATK.poison, attacker, defender);
  const passivePoisonApplied = evaded
    ? []
    : applyReactivePassives(defender, attacker, { failedEvade: true });
  const cleanseTarget = ATK.cleanse?.target === "opponent"
    ? defender
    : ATK.cleanse?.target === "self" || !ATK.cleanse?.target
      ? attacker
      : (options.cleanseTarget ?? defender);
  const cleanseResult = !evaded && ATK.cleanse
    ? cleanseStatusEffects(
        cleanseTarget,
        ATK.cleanse,
        options.fighters ?? [attacker, defender],
      )
    : null;

  // A successful evade prevents stun.
  // A failed evade means the attack connected.
  const stunNotAppliedReason = evaded ? "evaded" : null;

  const stunnedAttacks = evaded
    ? []
    : applyStun(ATK.stun, attacker, defender, {
        selectedAttackIds: options.selectedAttackIds ?? [],
        fighters: options.fighters ?? [attacker, defender],
      });

  consumeAttack(ATK);

  return {
    attacker,
    defender,
    evaded,
    manaSpent,
    damageReceived,
    comboHits: comboResolution.comboHits,
    manaRestored: comboResolution.manaRestored,
    buffsApplied,
    debuffsApplied,
    stunnedAttacks,
    poisonApplied: [...poisonApplied, ...passivePoisonApplied],
    passivePoisonApplied,
    cleanseResult,
    stunNotAppliedReason,
    buffNotAppliedReason,
    debuffNotAppliedReason,
    sacrificePaid: sacrificeHealth,
    overdriveStage: overdriveStage ?? null,
    overdriveBonus: overdriveStage ? {
      damage: Math.max(0, Number(overdriveStage.damageBonus) || 0),
      speed: Math.max(0, Number(overdriveStage.speedBonus) || 0),
    } : null,
    action: evaded ? "evade" : "attack",
  };
}

export {
  attackCharacter,
  currentHealth,
  evadeAttack,
  applyEffects,
  applyHeal,
  applyPoison,
  cleanseStatusEffects,
  tickPoison,
  getPoisonTickEvents,
  startRegenerationEffect,
  tickRegenerationEffects,
  consumeAttack,
  canUseAttack,
  getOverdriveStage,
  canFighterUseAttack,
  getEligibleStunTargets,
  canApplyStun,
  applyStun,
};
