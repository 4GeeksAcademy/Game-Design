import TogaImage from "../../assets/img/Toga.png";

import Attack1 from "../../assets/img/Attack_IMAGES/Jagged_Spinning_Knife.jpg";
import Attack2 from "../../assets/img/Attack_IMAGES/Sting Dance.jpg";
import Attack3 from "../../assets/img/Attack_IMAGES/Blood Sucker.png";
import Attack4 from "../../assets/img/Attack_IMAGES/Close-Quarters Knife Combo.jpeg";
import Attack5 from "../../assets/img/Attack_IMAGES/Crimson Scythe.png";
import Attack6 from "../../assets/img/Attack_IMAGES/Deadly Waltz.png";

const Toga = {
  name: "Himiko Toga",
  image: TogaImage,

  slot: 6, // Maximum attacks this character can equip.
  // Base Stats
  health: 65,
  maximumHealth: 65,

  mana: 150,
  maximumMana: 150,
  manaRegen: 47,

  defense: {
    amount: 10,
  },

  agility: 77,

  cooldown: 5,
  maximumCooldown: 5,
  recovery: 2,

  attacks: [
    {
      // Official move name
      name: "Jagged Spinning Knife",
      image: Attack1,
      damage: 22,
      speed: 38,
      cost: 9,
      state: true,
      buffRequiresHit: true,
      debuffRequiresHit: true,
      buff: {
        health: 7,
        agility: 3,
      },
      debuff: {
        health: 3,
      }
    },

    {
      // Official move name
      name: "Sting Dance",
      image: Attack2,
      damage: 48,
      speed: 42,
      cost: 20,
      state: true,
      buffRequiresHit: true,
      debuffRequiresHit: true,
      buff: {
        health: 11,
        agility: 4,
      },
      debuff: {
        health: 10,
      }
    },

    {
      // Official move name
      name: "Blood Sucker",
      locked: true,
      unlockCost: 30000,
      image: Attack3,
      damage: 30,
      speed: 35,
      cost: 18,
      state: true,
      buffRequiresHit: true,
      turnCooldown: 6,
      buff: {
        health: 65,
        mana: 35,
        manaRegen: 34,
      },
    },

    {
      // Descriptive gameplay name, not an official named technique
      name: "Close-Quarters Knife Combo",
      image: Attack4,
      damage: 60,
      speed: 65,
      cost: 25,
      state: true,
      buffRequiresHit: true,
      debuffRequiresHit: true,
      buff: {
        health: 14,
        agility: 5,
        cooldown: 1,
      },
      debuff: {
        health: 14,
      }
    },

    {
      // Official ultimate move
      name: "Vampiric Flurry: Crimson Scythe",
      image: Attack5,
      damage: 73,
      speed: 42,
      cost: 38,
      state: true,
      buffRequiresHit: true,
      buff: {
        health: 18,
        agility: 3,
      },
      debuff: {
        health: 18,
      }
    },

    {

      name: "Deadly Strike: Gory Stab",
      locked: true,
      unlockCost: 70000,
      image: Attack6,
      damage: 45,
      speed: 70,
      cost: 48,
      state: true,
      buffRequiresHit: true,
      debuffRequiresHit: true,
      buff: {
        health: 8,
        agility: 5,
      },
      debuff: {
        health: 16,
        defense: 6,
      }
    },
  ],
};

export default Toga;
