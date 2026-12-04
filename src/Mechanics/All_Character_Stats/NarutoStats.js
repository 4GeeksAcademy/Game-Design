import NarutoArenaImage from "../../assets/img/Naruto.png";

import Attack1 from "../../assets/img/Attack_IMAGES/Rasengan.jpeg";
import Attack2 from "../../assets/img/Attack_IMAGES/Multiple Shadow Clone Jutsu.png";
import Attack3 from "../../assets/img/Attack_IMAGES/Wind Style: Rasenshuriken.jpeg";
import Attack4 from "../../assets/img/Attack_IMAGES/NarutoSageMode.webp";
import Attack5 from "../../assets/img/Attack_IMAGES/Tailed Beast Bomb Rasenshuriken.jpeg";
import BigBallRasenganImage from "../../assets/img/Attack_IMAGES/Big Ball Rasengan.jpeg";
import Attack7 from "../../assets/img/Attack_IMAGES/Kunai Throw.jpg";

const Naruto = {
  name: "Naruto Uzumaki",
  image: NarutoArenaImage,

  slot: 5, // Maximum attacks this character can equip.

  health: 140,
  mana: 175,
  maximumMana: 175,
  manaRegen: 69,
  cooldown: 3,
  maximumCooldown: 3,
  recovery: 1,
  agility: 55,
  defense: {
    amount: 45,
    active: true,
  },

  attacks: [
    {
          id: "-kunai-throw",
          name: "Kunai Throw",
          image: Attack7,
          description: "Throws a kunai at the opponent with quick precision.",
          damage: 30,
          speed: 40,
          cost: 3,
          state: true,
        },
    {
      name: "Rasengan",
      image: Attack1,
      damage: 45,
      speed: 30,
      cost: 15,
      state: true,
      debuff: {
        defense: 15,
      },
      // STUN CONFIGURATION
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 2, // attacks affected
        duration: 2, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
    },

    {
      name: "Multiple Shadow Clone Jutsu",
      image: Attack2,
      damage: 25,
      speed: 75,
      cost: 15,
      state: true,
      turnCooldown: 3,
      buff: {
        cooldown: 7,
        maximumCooldown: 7,
        recovery: 1,
      },
    },

    {
      name: "Wind Style: Rasenshuriken",
      image: Attack3,
      damage: 65,
      speed: 40,
      turnCooldown: 2,
      cost: 50,
      state: true,
      debuff: {
        health: 50,
        defense: 30,
        agility: 13,
      },
      // STUN CONFIGURATION
      stun: {
        type: "all", // "selected" | "random" | "all"
        duration: 3, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
    },
    {
      name: "Sage Mode",
      locked: true,
      unlockCost: 15000,
      image: Attack4,
      damage: 0,
      speed: 0,
      cost: 60,
      turnCooldown: 5,
      state: true,
      buff: {
        agility: 10,
        mana: 100,
        defense: 40,
        agility: 15,
      },
    },
    {
      name: "Tailed Beast Bomb Rasenshuriken",
      locked: true,
      unlockCost: 700000,
      image: Attack5,
      damage: 135,
      uses: 1,
      speed: 50,
      cost: 117,
      state: true,
      debuff: {
        health: 50,
      },
      // STUN CONFIGURATION
      stun: {
        type: "all", // "selected" | "random" | "all"
        duration: 3, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
    },
    {
      id: "naruto-festival-big-ball-rasengan",
      name: "Big Ball Rasengan",
      image: BigBallRasenganImage,
      description: "Naruto forms an enlarged Rasengan, delivering a heavier impact than his standard technique.",
      festivalExclusive: true,
      locked: true,
      damage: 68,
      speed: 42,
      cost: 42,
      state: true,
      debuff: { defense: 8 },
      debuffRequiresHit: true,
    },
  ],
};

export default Naruto;
