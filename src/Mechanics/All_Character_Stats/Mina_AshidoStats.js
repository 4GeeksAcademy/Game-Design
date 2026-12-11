import minaArenaImage from "../../assets/img/MinaAshidoArena.jpg";

import Attack1 from "../../assets/img/Attack_IMAGES/Acid Shot.jpeg";
import Attack2 from "../../assets/img/Attack_IMAGES/Acid Blast.webp";
import Attack3 from "../../assets/img/Attack_IMAGES/Acid Bomb.jpeg";
import Attack4 from "../../assets/img/Attack_IMAGES/Acid Corrosion.webp";
import AlmaImage from "../../assets/img/Attack_IMAGES/Alma.jpeg";

// Canonical Mina move references. Kept as direct image sources so each move
// has distinct artwork without duplicating an unrelated local attack asset.
const AcidVeilImage =
  "https://miro.medium.com/v2/resize%3Afit%3A1400/1%2Ajz2115V1XzDln-u00Urd1g.png";
const AcidLaybackImage = "https://static.deltiasgaming.com/2025/01/Mina.jpg";
const AcidmanImage =
  "https://myheroui.com/assets/card_arts/chara_l_1114006_01.webp";

const mina = {
  name: "Mina Ashido",
  image: minaArenaImage,

  slot: 6, // Six equipped attacks; players choose from Mina’s expanded move pool.

  health: 95,
  mana: 95,
  maximumMana: 95,
  manaRegen: 45,
  cooldown: 4,
  maximumCooldown: 4,
  recovery: 1,
  agility: 36,
  defense: {
    amount: 60,
    active: true,
  },

  // Acidman becomes dangerous to strike while its transformation is active.
  passives: {
    acidmanRetaliation: {
      enabled: true,
      name: "Acidman: Corrosive Contact",
      description:
        "While Acidman is active, an opponent who attacks Mina receives one poison stack that deals 3 damage on its next poison tick, unless Mina successfully evades the attack.",
      activeWhile: { sourceAttackId: "mina-acidman" },
      trigger: {
        event: "when-attacked",
        includeBlocked: true,
        includeFailedEvade: true,
      },
      poison: { stacks: 1, damagePerStack: 3 },
    },
  },

  attacks: [
    {
      id: "mina-acid-veil",
      name: "Acid Veil",
      image: AcidVeilImage,
       locked: true,
      unlockCost: 50000,
      description:
        "Mina raises a viscous acid barrier to blunt incoming pressure.",
      damage: 15,
      speed: 45,
      cost: 14,
      turnCooldown: 2,
      uses: 5,
      state: true,
      buff: { defense: 32, agility: 4, cooldown: 2, maximumCooldown: 2 },
      poison: { stacks: 2, damagePerStack: 4 },
      duration: 1,
      characterModifiers: {
        agility: {
          multiplier: 1.1,
          amount: 4
        },
        defense: {
          multiplier: 1.15,
          amount: 22,
        },

         maximumCooldown: {
          amount: 2,
         },
         cooldown: {
          amount: 2,
         }
      },
    },

    {
      id: "mina-acid-layback",
      name: "Acid Layback",
      image: AcidLaybackImage,
      description:
        "Mina lubricates the ground with acid and spins forward at high speed.",
      damage: 44,
      speed: 75,
      cost: 24,
      state: true,
      buff: { agility: 8, defense: 11 },
      buffRequiresHit: true,
      debuff: { defense: 11 },
      debuffRequiresHit: true,
      poison: { stacks: 1, damagePerStack: 5 },
    },

    {
      id: "mina-acidman",
      name: "Acidman",
      image: AcidmanImage,
       locked: true,
      unlockCost: 100000,
      description:
        "Mina coats her body in high-viscosity acid, forming a defensive armor.",
      damage: 0,
      speed: 0,
      cost: 27,
      turnCooldown: 7,
      state: true,
      buff: {  agility: 5, },
      poison: { stacks: 1, damagePerStack: 2 },
      duration: 3,
      characterModifiers: {
        defense: {
          multiplier: 1.1,
          amount: 10,
        },
        manaRegen: {
          multiplier: 1.2,
          amount: 5,
        },
        mana: { amount: 50 },

        cooldown: {
          amount: 1,
        },
      },
    },

    {
      name: "Acid Shot",
      image: Attack1,
      damage: 14,
      speed: 68,
      cost: 12,
      state: true,
      locked: true,
      unlockCost: 25000,

      buff: {
        mana: 25,
      },
      debuffRequiresHit: true,
      debuff: {
        health: 5,
        mana: 5,
        agility: 2,
      },
      // STUN CONFIGURATION
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 1, // attacks affected
        duration: 1, // how long it will last
      },
      poison: {
        stacks: 1,
        damagePerStack: 3,
      },
    },

    {
      name: "Acid Blast",
      image: Attack2,
      damage: 50,
      speed: 58,
      cost: 15,
      buff: {
        defense: 3,
      },
      debuff: {
        health: 7,
      },
      // STUN CONFIGURATION
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 1, // attacks affected
        duration: 1, // how long it will last
      },
      poison: {
        stacks: 2,
        damagePerStack: 2,
      },

      state: true,
    },

    {
      name: "Acid Bomb",

      image: Attack3,
      damage: 53,
      speed: 40,
      cost: 40,
      turnCooldown: 1,
      buffRequiresHit: true,
      buff: {
        defense: 6,
      },
      debuff: {
        health: 15,
        defense: 5,
        agility: 16,
        cooldown: 2,
        maximumCooldown: 2,
        recovery: 1,
      },
      // STUN CONFIGURATION
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 3, // attacks affected
        duration: 1, // how long it will last
      },
      poison: {
        stacks: 4,
        damagePerStack: 4,
      },

      state: true,
    },

    {
      name: "Acid Corrosion",
      image: Attack4,
      locked: true,
      unlockCost: 40000,
      damage: 12,
      speed: 55,
      cost: 25,
      turnCooldown: 4,
      buffRequiresHit: true,
      buff: {
        defense: 20,
      },
      debuffRequiresHit: true,
      debuff: {
        health: 30,
        defense: 10,
        agility: 10,
        cooldown: 1,
        recovery: 1,
      },
      state: true,
      // STUN CONFIGURATION
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 1, // attacks affected
        duration: 2, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,

      poison: {
        stacks: 9,
        damagePerStack: 2,
      },
    },
    {
      id: "mina-festival-alma",
      name: "Alma",
      image: AlmaImage,
      description:
        "Mina raises her acid's solubility to its maximum and hurls the corrosive mass at her opponent.",
      festivalExclusive: true,
      locked: true,
      damage: 45,
      speed: 55,
      cost: 37,
      turnCooldown: 3,
      state: true,
      sacrifice: { health: 16 },
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 4, // attacks affected
        duration: 4, // how long it will last
      },

      // Only apply stun if the attack successfully hits.

      poison: {
        stacks: 5,
        damagePerStack: 7,
      },

      debuff: {
        health: 20,
        defense: 10,
        agility: 10,
        cooldown: 3,
        maximumCooldown: 3,
        recovery: 1,
      },
    },
  ],
};

export default mina;
