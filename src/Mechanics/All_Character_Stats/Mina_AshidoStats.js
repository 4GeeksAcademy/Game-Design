import minaArenaImage from "../../assets/img/MinaAshidoArena.jpg";

import Attack1 from "../../assets/img/Attack_IMAGES/Acid Shot.jpeg"
import Attack2 from "../../assets/img/Attack_IMAGES/Acid Blast.webp"
import Attack3 from "../../assets/img/Attack_IMAGES/Acid Bomb.jpeg"
import Attack4 from "../../assets/img/Attack_IMAGES/Acid Corrosion.webp";
import AlmaImage from "../../assets/img/Attack_IMAGES/Alma.jpeg"

const mina = {
  name: "Mina Ashido",
  image: minaArenaImage,

  slot: 4, // Maximum attacks this character can equip.

  health: 95,
  mana: 95,
  maximumMana: 95,
  manaRegen: 35,
  cooldown: 3,
  maximumCooldown: 3,
  recovery: 1,
  agility: 20,
  defense: {
    amount: 25,
    active: true,
  },

  attacks: [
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
      poisonRequiresHit: true,
    },

    {
      name: "Acid Blast",
      image: Attack2,
      damage: 25,
      speed: 30,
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
      poisonRequiresHit: true,
      state: true,
    },

    {
      name: "Acid Bomb",
      
      image: Attack3,
      damage: 40,
      speed: 20,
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
      poisonRequiresHit: true,
      state: true,
    },

    {
      name: "Acid Corrosion",
      image: Attack4,
      locked: true,
      unlockCost: 40000,
      damage: 10,
      speed: 20,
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
      poisonRequiresHit: true,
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
      poisonRequiresHit: true,
       debuff: { health: 20, defense: 10, agility: 10, cooldown: 3, recovery: 1 },
    },
  ],
};

export default mina;
