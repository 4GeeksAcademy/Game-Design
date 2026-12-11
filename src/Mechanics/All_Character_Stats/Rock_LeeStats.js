import RockLeeArena from "../../assets/img/RockLeeArena.jpg";

import Attack1 from "../../assets/img/Attack_IMAGES/Hidden Lotus Awakening.png";
import Attack2 from "../../assets/img/Attack_IMAGES/Rapid Fists.jpeg";
import Attack3 from "../../assets/img/Attack_IMAGES/Leaf Hurricane.jpeg";
// import Attack4 from ""
import Attack5 from "../../assets/img/Attack_IMAGES/Barrier Breaker Kick.jpeg";
import Attack6 from "../../assets/img/Attack_IMAGES/Ultra Wind Wave.png";

const rockLee = {
  name: "Rock Lee",
  image: RockLeeArena,

  slot: 6, // Maximum attacks this character can equip.

  health: 80,
  mana: 60,
  maximumMana: 60,
  manaRegen: 35,
  cooldown: 4,
  maximumCooldown: 4,
  recovery: 2,
  agility: 50,
  defense: {
    amount: 33,
    active: true,
  },

  attacks: [
    {
      name: "Hidden Lotus Awakening",
      locked: true,
      unlockCost: 8000,
      image: Attack1,
      damage: 0,
      speed: 0,
      cost: 40,
      uses: 1,
      turnCooldown: 5,
      buff: {
        agility: 35,
        mana: 100,
        defense: 10,
        cooldown: 3,
        maximumCooldown: 3,
        recovery: 1,
      },
      state: true,
    },

    {
      name: "Rapid Fists",
      image: Attack2,
      damage: 15,
      speed: 45,
      cost: 5,
      buffRequiresHit: true,
      buff: {
        agility: 5,
        mana: 20,
      },
      state: true,
    },

    {
      name: "Leaf Hurricane",
      image: Attack3,
      damage: 35,
      speed: 45,
      cost: 11,
      buff: {
        agility: 4,
        manaRegen: 7,
      },
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 1, // attacks affected
        duration: 1, // how long it will last
      },
      stunRequiresHit: true,
      state: true,
    },

    {
      name: "Youthful Burst",
      // image: Attack4,
      damage: 30,
      speed: 70,
      cost: 17,
      buff: {
        agility: 9,
        mana: 10,
      },
      state: true,
    },

    {
      name: "Barrier Breaker Kick",
      image: Attack5,
      damage: 20,
      speed: 55,
      cost: 20,
      debuffRequiresHit: true,
      buff: {
        agility: 2,
        mana: 5,
      },
      debuff: {
        defense: 20,
        cooldown: 1,
      },
      state: true,
    },

    {
      name: "Ultra Wind Wave",
      locked: true,
      unlockCost: 300,
      image: Attack6,
      uses: 2,
      turnCooldown: 5,
      damage: 140,
      speed: 90,
      cost: 50,
      buff: {
        agility: 10,
        maximumCooldown: 1,
        recovery: 1,
        defense: 5,
      },
      debuff: {
        defense: 5,
        agility: 10,
        maximumCooldown: 2,
        recovery: 1,
      },
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 4, // attacks affected
        duration: 3, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,

      state: true,
    },
  ],
};

export default rockLee;
