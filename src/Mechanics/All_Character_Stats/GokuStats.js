import GokuImage from "../../assets/img/Goku.jpeg";

import Attack1 from "../../assets/img/Attack_IMAGES/kamekameha.jpeg";
import Attack2 from "../../assets/img/Attack_IMAGES/One inch punch.jpeg";
import Attack3 from "../../assets/img/Attack_IMAGES/Kaio Ken 20x.jpeg";
import Attack4 from "../../assets/img/Attack_IMAGES/Meteor Knuckle.jpeg";
import Attack5 from "../../assets/img/Attack_IMAGES/Meteor Barrage.jpeg";
import Attack6 from "../../assets/img/Attack_IMAGES/Dragon Fists.jpeg";
import Attack7 from "../../assets/img/Attack_IMAGES/Goku's Super Saiyan.jpeg";
import Attack8 from "../../assets/img/Attack_IMAGES/Spirit Bomb.jpeg";
import SuperKamehamehaImage from "../../assets/img/Attack_IMAGES/Super Kamekameha.jpeg";
import MeteorCombinationImage from "../../assets/img/Attack_IMAGES/Meteor Barrage.jpeg";
import InstantTransmissionImage from "../../assets/img/Attack_IMAGES/GokuKamekameha.jpeg";
import KaiokenRushImage from "../../assets/img/Attack_IMAGES/Rapid Fists.jpeg";

const Goku = {
  name: "Goku",
  image: GokuImage,

  slot: 7, // Maximum attacks this character can equip.
  // Base Stats
  health: 170,
  maximumHealth: 170,

  mana: 130,
  maximumMana: 130,
  manaRegen: 71,

  defense: {
    amount: 50,
  },

  agility: 50,

  cooldown: 4,
  maximumCooldown: 4,
  recovery: 2,

  attacks: [
    {
      id: "goku-one-inch-punch",
      name: "One Inch Punch",
      image: Attack2,
      damage: 68,
      speed: 10,
      cost: 5,
      state: true,
    },
    {
      id: "goku-kamehameha",
      name: "Kamehameha",
      image: Attack1,
      damage: 61,
      speed: 40,
      cost: 14,
      state: true,
    },
    {
      id: "goku-meteor-knuckle",
      name: "Meteor Knuckle",
      image: Attack4,
      damage: 55,
      speed: 30,
      cost: 21,
      state: true,
    },
    {
      id: "goku-punching-barrage",
      name: "Punching Barrage",
      image: Attack5,
      damage: 55,
      speed: 55,
      cost: 30,
      state: true,
    },
    {
      id: "goku-dragon-fist",
      name: "Dragon Fist",
      image: Attack6,
      damage: 92,
      speed: 47,
      cost: 34,
      state: true,
    },
    {
      name: "Kaio-ken 20x",
      id: "goku-kaio-ken-20x",
      locked: true,
      unlockCost: 20000,
      image: Attack3,
      damage: 0,
      speed: 0,
      cost: 40,
      state: true,
      turnCooldown: 6,
      duration: 3,
      buff: {
        agility: 40,
        manaRegen: 12,
        defense: 20,
        recovery: 2,
      },
      attackModifiers: {
        targetAttackIds: [
          "goku-one-inch-punch",
          "goku-kamehameha",
          "goku-meteor-knuckle",
           "goku-punching-barrage",
           "goku-dragon-fist",
        ],
        stats: {
          damage: {
            multiplier: 1.2,
            amount: 20,
          },
          speed: {
            multiplier: 1.1, // you can add amount along with multiplier too for aditional effect
          },
          cost: {
            multiplier: 0.8,
          },
        },
      },
    },
    {
      name: "Super Saiyan",
      id: "goku-super-saiyan",
      locked: true,
      unlockCost: 45000,
      image: Attack7,
      damage: 0,
      speed: 0,
      cost: 70,
      uses: 2,
      turnCooldown: 5,
      state: true,
      duration: 4,
      buff: {
        health: 130,
        mana: 130,
        agility: 40,
        defense: 20,
        cooldown: 3,
        maximumCooldown: 3,
      },
      attackModifiers: {
        targetAttackIds: [
          "goku-one-inch-punch",
          "goku-kamehameha",
          "goku-meteor-knuckle",
           "goku-punching-barrage",
           "goku-dragon-fist",
           "Spirit-Bomb",
        ],
        stats: {
          damage: {
            multiplier: 1.2,
            amount: 5,
          },
          speed: {
            multiplier: 1.3,
          },
        },
      },
    },

    {
      id: "goku-meteor-combination",
      name: "Meteor Combination",
      image: MeteorCombinationImage,
      description: "Goku launches a relentless aerial rush before finishing with a powerful strike.",
      damage: 96,
      speed: 58,
      cost: 32,
      state: true,
      combo: { hits: 4, damagePerHit: 24 },
      turnCooldown: 2,
    },
    {
      id: "goku-instant-transmission-kamehameha",
      name: "Instant Transmission Kamehameha",
      image: InstantTransmissionImage,
      description: "Goku vanishes, reappears at close range, and fires a point-blank Kamehameha.",
      damage: 88,
      speed: 72,
      cost: 38,
      state: true,
      combo: { hits: 2, damagePerHit: 44 },
      turnCooldown: 2,
    },
    {
      id: "goku-kaio-ken-assault",
      name: "Kaio-ken Assault",
      image: KaiokenRushImage,
      description: "Goku surges forward with a rapid sequence of Kaio-ken-enhanced blows.",
      damage: 84,
      speed: 66,
      cost: 35,
      state: true,
      combo: { hits: 3, damagePerHit: 28 },
      buffRequiresHit: true,
      buff: { agility: 5 },
    },
    {
      name: "Spirit Bomb",
      locked: true,
      unlockCost: 300,
      locked: true,
      unlockCost: 300,
      id: "Spirit-Bomb",
      image: Attack8,
      damage: 110,
      speed: 20,
      cost: 130,
      uses: 1,
      state: true,
      buff: {
        manaRegen: -12,
      },
    },
    {
      id: "goku-festival-super-kamehameha",
      name: "Super Kamehameha",
      image: SuperKamehamehaImage,
      description: "Goku gathers a greater amount of ki to unleash a devastating Kamehameha.",
      festivalExclusive: true,
      locked: true,
      damage: 100,
      speed: 28,
      cost: 85,
      uses: 1,
      turnCooldown: 4,
      state: true,
    },
  ],
};

export default Goku;
