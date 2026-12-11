import OchacoArenaImage from "../../assets/img/Ochaco.png";

import Attack1 from "../../assets/img/Attack_IMAGES/Zero Gravity.jpeg";
import Attack2 from "../../assets/img/Attack_IMAGES/Release!.png";
import Attack3 from "../../assets/img/Attack_IMAGES/Gunhead Martial Arts.jpeg";
import Attack4 from "../../assets/img/Attack_IMAGES/Meteor Fafrotskies.jpeg";
import Attack5 from "../../assets/img/Attack_IMAGES/Zero Gravity: Floating Combo.jpeg";

const Ochaco = {
  name: "Ochaco Uraraka",
  image: OchacoArenaImage,

  slot: 5, // Maximum attacks this character can equip.

  health: 90,
  mana: 120,
  maximumMana: 120,
  manaRegen: 68,
  cooldown: 3,
  maximumCooldown: 3,
  recovery: 2,
  agility: 37,
  defense: {
    amount: 32,
    active: true,
  },

  attacks: [
    {
      name: "Zero Gravity",
      image: Attack1,
      damage: 15,
      speed: 45,
      cost: 7,
      state: true,
      turnCooldown: 1,
      debuff: {
        agility: 20,
        defense: 20,
        cooldown: 1,
      },
    },

    {
      name: "Release!",
      image: Attack2,
      damage: 35,
      speed: 45,
      cost: 7,
      state: true,
      debuffRequiresHit: true,
      turnCooldown: 2,
      debuff: {
        health: 5,
        defense: 8,
        recovery: 1,
      },
    },

    {
      name: "Gunhead Martial Arts",
      image: Attack3,
      damage: 25,
      speed: 55,
      cost: 12,
      state: true,
      buff:{
        mana: 20,
      },

      debuff: {
        defense: 8,
      },
    },

    

    {
      name: "Zero Gravity: Floating Combo",
      locked: true,
      unlockCost: 13000,
      image: Attack5,
      turnCooldown: 3,
      damage: 20,
      speed: 68,
      cost: 18,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        defense: 25,
        agility: 25,
        cooldown: 2,
      },
    },

    {
      name: "Meteor Fafrotskies",
      locked: true,
      unlockCost: 100000,
      image: Attack4,
      damage: 85,
      speed: 124,
      cost: 40,
      uses: 2,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        agility: 40,
        defense: 40,
      },
    },
  ],
};

export default Ochaco;