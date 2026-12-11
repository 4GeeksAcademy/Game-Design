import minaArenaImage from "../../assets/img/MinaAshidoArena.jpg";

import Attack1 from "../../assets/img/Attack_IMAGES/Acid Shot.jpeg"
import Attack2 from "../../assets/img/Attack_IMAGES/Acid Blast.webp"
import Attack3 from "../../assets/img/Attack_IMAGES/Acid Bomb.jpeg"
import Attack4 from "../../assets/img/Attack_IMAGES/Acid Corrosion.webp";
import AlmaImage from "../../assets/img/Attack_IMAGES/Alma.jpeg"

// Canonical Mina move references. Kept as direct image sources so each move
// has distinct artwork without duplicating an unrelated local attack asset.
const AcidVeilImage = "https://miro.medium.com/v2/resize%3Afit%3A1400/1%2Ajz2115V1XzDln-u00Urd1g.png";
const AcidLaybackImage = "https://static.deltiasgaming.com/2025/01/Mina.jpg";
const AcidmanImage = "https://myheroui.com/assets/card_arts/chara_l_1114006_01.webp";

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

  attacks: [
    {
      id: "mina-acid-veil",
      name: "Acid Veil",
      image: AcidVeilImage,
      description: "Mina raises a viscous acid barrier to blunt incoming pressure.",
      damage: 0,
      speed: 35,
      cost: 18,
      turnCooldown: 2,
      state: true,
      buff: { defense: 12, agility: 4 },
    },

    {
      id: "mina-acid-layback",
      name: "Acid Layback",
      image: AcidLaybackImage,
      description: "Mina lubricates the ground with acid and spins forward at high speed.",
      damage: 24,
      speed: 65,
      cost: 22,
      turnCooldown: 1,
      state: true,
      buff: { agility: 8 },
      debuff: { defense: 3 },
      poison: { stacks: 1, damagePerStack: 2 },
    },

    {
      id: "mina-acidman",
      name: "Acidman",
      image: AcidmanImage,
      description: "Mina coats her body in high-viscosity acid, forming a defensive armor.",
      damage: 8,
      speed: 38,
      cost: 30,
      turnCooldown: 3,
      state: true,
      buff: { defense: 18, agility: 5 },
      poison: { stacks: 2, damagePerStack: 3 },
    },

    {
      name: "Acid Shot",
      image: Attack1,
      damage: 15,
      speed: 45,
      cost: 12,
      state: true,

      buff: {
        mana: 20,
      },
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

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
      poison: {
        stacks: 1,
        damagePerStack: 2,
      },
      
    },

    {
      name: "Acid Blast",
      image: Attack2,
      damage: 25,
      speed: 40,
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
      damage: 40,
      speed: 30,
      cost: 40,
      turnCooldown: 1,
      buffRequiresHit: true,
      buff: {
        defense: 6,
      },
      debuff: {
        health: 15,
        defense: 5,
        agility: 6,
        cooldown: 2,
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
      damage: 10,
      speed: 45,
      cost: 25,
      turnCooldown: 4,
      buffRequiresHit: true,
      buff: {
        defense: 10,
      },
      debuffRequiresHit: true,
      debuff: { health: 30, defense: 10, agility: 10, cooldown: 1, recovery: 1 },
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
      description: "Mina raises her acid's solubility to its maximum and hurls the corrosive mass at her opponent.",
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
      stunRequiresHit: true,

      poison: {
        stacks: 4,
        damagePerStack: 7,
      },

       debuff: { health: 20, defense: 10, agility: 10, cooldown: 3, recovery: 1 },
    },
  ],
};

export default mina;
