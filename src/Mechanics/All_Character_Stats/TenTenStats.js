import TenTenArenaImage from "../../assets/img/Tenten.jpg";

import Attack1 from "../../assets/img/Attack_IMAGES/Kunai Throw.jpg";
import Attack2 from "../../assets/img/Attack_IMAGES/Jidanda.png";
import Attack3 from "../../assets/img/Attack_IMAGES/Explosive Tags.png";
import Attack4 from "../../assets/img/Attack_IMAGES/Segmented Iron Dome.png";
import Attack5 from "../../assets/img/Attack_IMAGES/Twin Rising Dragons.png";
import Attack6 from "../../assets/img/Attack_IMAGES/Bashosen: Scroll Of Fire.png";
import Attack7 from "../../assets/img/Attack_IMAGES/Bashōsen: Coil of Wind.png";

const TenTen = {
  name: "Tenten",
  image: TenTenArenaImage,

  slot: 7, // Maximum attacks this character can equip.

  health: 95,
  mana: 100,
  maximumMana: 100,
  manaRegen: 45,
  cooldown: 4,
  maximumCooldown: 4,
  recovery: 1,
  agility: 65,

  defense: {
    amount: 27,
  },

  attacks: [
    {
      id: "tenten-kunai-throw",
      name: "Kunai Throw",
      image: Attack1,
      description: "Throws a kunai at the opponent with quick precision.",
      damage: 30,
      speed: 40,
      cost: 3,
      state: true,
    },

    {
      name: "Unsealing Jutsu - Jidanda",

      image: Attack2,
      damage: 35,
      speed: 45,
      cost: 10,
      state: true,
      debuff: {
        cooldown: 1,
      },
    },

    {
      id: "tenten-explosive-tags",
      name: "Explosive Tags",
      image: Attack3,
      description:
        "Throws explosive tags that damage the opponent and reduce their agility.",
      damage: 25,
      speed: 25,
      cost: 12,
      state: true,
      debuff: {
        health: 13,
        agility: 10,
      },
    },

    {
      name: "Unsealing Technique: Segmented Iron Dome",
      image: Attack4,
      damage: 0,
      speed: 0,
      cost: 30,
      state: true,
      turnCooldown: 1,
      uses: 1,
      buff: {
        defense: 60,
        cooldown: 3,
        maximumCooldown: 3,
      },
    },

    {
      name: "Twin Rising Dragons",
      image: Attack5,
      description:
        "Uses her scrolls to unleash a large wave of weapons against the opponent.",
      damage: 42,
      speed: 60,
      cost: 25,
      state: true,
      debuff: {
        agility: 10,
        cooldown: 1,
      },
    },

    {
      name: "Bashosen: Scroll Of Fire",
      locked: true,
      unlockCost: 10000,
      image: Attack6,
      damage: 70,
      speed: 70,
      cost: 45,
      state: true,
      debuff: {
        health: 10,
        defense: 3,
        mana: 20,
        maximumCooldown: 1,
      },
    },

    {
      name: "Bashōsen: Coil of Wind",
      locked: true,
      unlockCost: 11000,
      image: Attack7,
      description:
        "Attacks with a chained sickle, dealing damage and weakening the opponent's defense.",
      damage: 70,
      speed: 71,
      cost: 45,
      state: true,
      debuff: {
        health: 3,
        defense: 7,
        manaRegen: 7,
        cooldown: 1,
      },
       stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 3, // attacks affected
        duration: 1, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: false,
    },
  ],
};

export default TenTen;
