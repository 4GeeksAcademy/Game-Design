import { attackCharacter, evadeAttack, canFighterUseAttack } from "./Health.js";

function aiChooseAttack(ai) {
  let availableAttacks = ai.attacks.filter((attack) => {
    return canFighterUseAttack(ai, attack);
  });

  if (availableAttacks.length === 0) {
    console.log("AI has no available attacks!");
    return null;
  }

  let randomAttack =
    availableAttacks[Math.floor(Math.random() * availableAttacks.length)];

  return randomAttack;
}

function aiChooseHealTarget(ai, teammates) {
  if (!ai || !Array.isArray(teammates)) return null;

  // Easy AI doesn't evaluate health percentages.
  // It simply chooses a random living teammate.
  const availableTeammates = teammates.filter(
    (fighter) => fighter.id !== ai.id && fighter.health > 0,
  );

  if (availableTeammates.length === 0) return null;

  const randomIndex = Math.floor(Math.random() * availableTeammates.length);

  return availableTeammates[randomIndex];
}

function aiChooseStunTargets(defender, stun) {
  if (
    !defender ||
    !Array.isArray(defender.attacks) ||
    !stun ||
    stun.type !== "selected"
  ) {
    return [];
  }

  const eligibleAttacks = defender.attacks
    .filter((attack) => attack && (attack.stunned?.remainingRounds ?? 0) <= 0)
    .map((attack) => {
      let score = 0;

      score += Math.max(0, attack.damage ?? 0) * 1.5;
      score += Math.max(0, attack.speed ?? 0) * 0.5;

      if (attack.buff) score += 12;
      if (attack.debuff) score += 14;
      if (attack.heal) score += 16;
      if (attack.stun) score += 18;

      score -= Math.max(0, attack.cost ?? 0) * 0.6;

      return {
        attack,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);

  const amount = Math.max(1, Number(stun.amount) || 1);

  return eligibleAttacks
    .slice(0, amount)
    .map(({ attack }) => attack.id ?? attack.name);
}

// AI randomly chooses to defend or evade.

// function aiDefendOrEvade(attack, attacker, defender) {
//   // Buff cards should activate directly without being blocked or evaded.
//   if (attack.buff) {
//     return attackCharacter(attack, attacker, defender);
//   }

//   let result;

//   // Only defend or evade if defensive charges are available.
//   if (defender.cooldown > 0) {
//     if (Math.random() < 0.5) {
//       // Defend
//       const damageReceived = Math.max(
//         0,
//         attack.damage - defender.defense.amount,
//       );

//       result = attackCharacter(
//         attack,
//         attacker,
//         defender,
//         defender.defense.amount,
//       );

//       if (result) {
//         defender.cooldown -= 1;
//         result.damageReceived = damageReceived;
//         result.action = "defend";
//       }
//     } else {
//       // Evade
//       result = evadeAttack(attack, attacker, defender);

//       if (result) {
//         defender.cooldown -= 1;
//         result.action = "evade";
//       }
//     }
//   } else {
//     // No defensive charges left: take the attack normally.
//     result = attackCharacter(attack, attacker, defender);

//     if (result) {
//       result.action = "take damage";
//     }
//   }

//   if (result) {
//     console.log("AI defensive choice:", result.action);
//     console.log("Damage received:", result.damageReceived);
//   }

//   return result;
// }

function aiTurn(ai, player, showAttack, hideAttack, attacksPerTurn = 2, onResolveAttack) {
  let attacksResolved = 0;
  let currentAttack = null;
  let timer = null;
  let stopped = false;

  const clearAttackTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const finishTurn = () => {
    if (stopped) return;
    stopped = true;
    clearAttackTimer();
    currentAttack = null;
    aiFinishTurn(ai);
    hideAttack();
  };

  const scheduleNextAttack = () => {
    if (attacksResolved >= attacksPerTurn || player.health <= 0) {
      finishTurn();
      return;
    }

    timer = setTimeout(performNextAttack, 500);
  };

  const resolveCurrentAttack = () => {
    if (stopped || !currentAttack) return;

    clearAttackTimer();
    const attack = currentAttack;
    currentAttack = null;

    // A successful block or evade resolves the attack early. Otherwise,
    // the attack lands when the defense window expires.
    if (player.blocked === false) {
      const selectedAttackIds = aiChooseStunTargets(player, attack.stun);
      const result = attackCharacter(attack, ai, player, 0, {
        selectedAttackIds,
        fighters: [ai, player],
      });
      onResolveAttack?.(attack, ai, player, result);
    }

    player.blocked = false;
    attacksResolved += 1;
    hideAttack();
    scheduleNextAttack();
  };

  const performNextAttack = () => {
    if (stopped || attacksResolved >= attacksPerTurn || player.health <= 0) {
      finishTurn();
      return;
    }

    const attack = aiChooseAttack(ai);
    if (!attack) {
      finishTurn();
      return;
    }

    currentAttack = attack;
    showAttack(attack);

    // Keep the card visible for the full defensive window. Responding to a
    // block or evade cancels this timeout and advances immediately.
    timer = setTimeout(resolveCurrentAttack, 10000);
  };

  performNextAttack();

  return {
    respondToDefense() {
      if (stopped || !currentAttack) return false;
      // Battle.jsx has already applied the selected defense outcome. Mark
      // this attack as handled so it cannot deal damage a second time.
      player.blocked = true;
      resolveCurrentAttack();
      return true;
    },
    stop() {
      if (stopped) return;
      stopped = true;
      clearAttackTimer();
      currentAttack = null;
    },
  };
}
function aiFinishTurn(ai) {
  ai.turnFinished = true;
}

function aiDefendOrEvade(attack, attacker, defender, options = {}) {
  // Self-targeted healing does not require a defensive response from the opponent.
  if (attack?.heal?.target === "self") {
    return attackCharacter(attack, attacker, defender, 0, options);
  }
  // Pure effect abilities resolve directly.
  if ((attack.buff || attack.debuff) && !(attack.damage > 0)) {
    return attackCharacter(attack, attacker, defender, 0, options);
  }

  let result;

  if (defender.cooldown > 0) {
    if (Math.random() < 0.5) {
      const defense =
        typeof defender.defense === "object"
          ? (defender.defense?.amount ?? 0)
          : (defender.defense ?? 0);

      const damageReceived = Math.max(0, attack.damage - defense);

      result = attackCharacter(attack, attacker, defender, defense, {
        ...options,
        blocked: true,
      });

      if (result) {
        result.defender.cooldown = Math.max(
          0,
          (result.defender.cooldown ?? 0) - 1,
        );
        result.damageReceived = damageReceived;
        result.action = "defend";
      }
    } else {
      result = evadeAttack(attack, attacker, defender, options);

      if (result) {
        result.action = result.evaded ? "evade" : "attack";
      }
    }
  } else {
    result = attackCharacter(attack, attacker, defender, 0, options);

    if (result) {
      result.action = "take damage";
    }
  }

  return result;
}

export {
  aiChooseAttack,
  aiChooseHealTarget,
  aiTurn,
  aiFinishTurn,
  aiDefendOrEvade,
  aiChooseStunTargets,
};
