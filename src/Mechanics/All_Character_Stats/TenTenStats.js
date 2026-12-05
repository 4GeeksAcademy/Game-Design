import TenTenArenaImage from "../../assets/img/Tenten.jpg";

import Attack1 from "../../assets/img/Attack_IMAGES/Kunai Throw.jpg";
import Attack2 from "../../assets/img/Attack_IMAGES/Jidanda.png";
import Attack3 from "../../assets/img/Attack_IMAGES/Explosive Tags.png";
import Attack4 from "../../assets/img/Attack_IMAGES/Segmented Iron Dome.png";
import Attack5 from "../../assets/img/Attack_IMAGES/Twin Rising Dragons.png";
import Attack6 from "../../assets/img/Attack_IMAGES/Bashosen: Scroll Of Fire.png";
import Attack7 from "../../assets/img/Attack_IMAGES/Bashōsen: Coil of Wind.png";
import Attack8 from "../../assets/img/Attack_IMAGES/Shuriken Barrage.jpeg";
import Attack9 from "../../assets/img/Attack_IMAGES/Giant Fūma Shuriken.jpeg";
import Attack10 from "../../assets/img/Attack_IMAGES/Wire-Assisted Kunai Trap.jpeg";
import Attack11 from "../../assets/img/Attack_IMAGES/Weapon Scroll- Thousand Blades.jpeg";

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

    {
      id: "tenten-shuriken-barrage",
      name: "Shuriken Barrage",
      image: Attack8,
      description: "Unleashes a rapid volley of shuriken with precise aim.",
      damage: 38,
      speed: 55,
      cost: 16,
      state: true,
    },

    {
      id: "tenten-giant-fuma-shuriken",
      name: "Giant Fūma Shuriken",
      image: Attack9,
      description: "Hurls a massive Fūma shuriken for a powerful long-range strike.",
      damage: 58,
      speed: 50,
      cost: 21,
      state: true,
      debuff: {
        agility: 5,
      },
    },

    {
      id: "tenten-wire-assisted-kunai-trap",
      name: "Wire-Assisted Kunai Trap",
      image: Attack10,
      description: "Connects kunai with ninja wire to restrict the opponent's movement.",
      damage: 22,
      speed: 42,
      cost: 20,
      state: true,
      turnCooldown: 2,
      debuff: {
        agility: 12,
        cooldown: 1,
      },
       // STUN CONFIGURATION
      stun: {
        type: "selected", // "selected" | "random" | "all"
        amount: 2, // attacks affected
        duration: 2, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
    },

    {
      id: "tenten-weapon-scroll-thousand-blades",
      name: "Weapon Scroll: Thousand Blades",
      image: Attack11,
      description: "Unseals a storm of weapons from her scroll to overwhelm the opponent.",
      damage: 58,
      speed: 62,
      cost: 32,
      state: true,
       // STUN CONFIGURATION
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 1, // attacks affected
        duration: 1, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
    },
  ],
};

export default TenTen;
