// Bakugo Katsuki — Wild Cards character configuration.
import { createPassive } from "./Passive(list).js";
import BakugoImage from "../../assets/img/Bakugo.png";
import BakugoAttackImage1 from "../../assets/img/Attack_IMAGES/Cluster.jpeg";
import BakugoAttackImage2 from "../../assets/img/Attack_IMAGES/AP Shot.jpeg";
import BakugoAttackImage3 from "../../assets/img/Attack_IMAGES/Stun Grenade.jpeg";
import BakugoAttackImage4 from "../../assets/img/Attack_IMAGES/Explode-A-Pult.jpeg";
import BakugoAttackImage5 from "../../assets/img/Attack_IMAGES/AP Shot- Auto Cannon.jpeg";
import BakugoAttackImage6 from "../../assets/img/Attack_IMAGES/Machine Gun Turret.jpeg";
import BakugoAttackImage7 from "../../assets/img/Attack_IMAGES/Blast Rush Turbo.jpeg";
import BakugoAttackImage8 from "../../assets/img/Attack_IMAGES/Howitzer Impact.jpeg";
import BakugoAttackImage9 from "../../assets/img/Attack_IMAGES/Nitro Blitz.jpeg";
import BakugoAttackImage10 from "../../assets/img/Attack_IMAGES/Point Black Stun Grenade.jpeg";
import BakugoAttackImage11 from "../../assets/img/Attack_IMAGES/Land Mine Blast.jpeg";
const Bakugo = {
  id: "bakugo",
  name: "Katsuki Bakugo",
  image: BakugoImage,
  slot: 7,

  health: 95,
  maximumHealth: 95,
  mana: 131,
  maximumMana: 131,
  manaRegen: 61,
  defense: { amount: 46 },
  agility: 57,
  cooldown: 5,
  maximumCooldown: 5,
  recovery: 1,

  // Highest qualifying threshold applies; these bonuses do not stack.
  passives: {
    explosiveAdrenaline: createPassive("explosive-adrenaline", {
      thresholds: [
        { healthPercent: 70, attackSpeedMultiplier: 1.10, agility: 8 },
        { healthPercent: 45, attackSpeedMultiplier: 1.2, agility: 16 },
        { healthPercent: 20, attackSpeedMultiplier: 2.1, agility: 25 },
      ],
    }),
  },

  // Overdrive is optional per attack. Health is charged only when the move resolves.
  overdrive: {
    enabled: true,
    stages: [
      { healthPercent: 75, healthCost: 3, damageBonus: 10, speedBonus: 5 },
      { healthPercent: 50, healthCost: 5, damageBonus: 20, speedBonus: 10 },
      { healthPercent: 25, healthCost: 8, damageBonus: 35, speedBonus: 20 },
    ],
  },

  attacks: [
    {
      id: "bakugo-cluster",
      name: "Cluster",
      image: BakugoAttackImage1,
      damage: 0,
      speed: 0,
      cost: 10,
      state: true,
      locked: true,
      unlockCost: 600000,
      uses: 1,
      characterModifiers: {
        agility: {
          multiplier: 1.4,
        },
        mana: {
          amount: 40,
        },
        manaRegen: {
          multiplier: 1.3,
        },
        recovery: {
         amount: 1,
        },

         maximumCooldown: {
          amount: 2,
         },
         cooldown: {
          amount: 2,
         }
      },
      description: "Bakugo concentrates his sweat into a dense cluster of powerful explosions.",
    },
    {
      id: "bakugo-ap-shot",
      name: "AP Shot",
      image: BakugoAttackImage2,
      damage: 48,
      speed: 85,
      cost: 12,
      state: true,
      debuffRequiresHit: true,
      debuff: {
       health: 7,
      },
      sacrifice: {
        health: 1,
      },
      description: "A focused explosive blast fired from Bakugo's palm.",
    },
    {
      id: "bakugo-stun-grenade",
      name: "Stun Grenade",
      image: BakugoAttackImage3,
      damage: 23,
      speed: 62,
      cost: 12,
      state: true,
      turnCooldown: 2,
      debuffRequiresHit: true,
      debuff: {
        defense: 2,
      },
      stun: { type: "random", amount: 2, duration: 1 },
      stunRequiresHit: true,
      description: "A blinding flash explosion that disrupts an opponent's attack.",
    },
    {
      id: "bakugo-explode-a-pult",
      name: "Explode-A-Pult",
      image: BakugoAttackImage4,
      damage: 35,
      speed: 65,
      cost: 14,
      state: true,
      overdrive: true,
      debuffRequiresHit: true,
      debuff: {
        defense: 5,
      },
      description: "A powerful close-range blast launched with a sweeping motion.",
    },
    {
      id: "bakugo-ap-shot-auto-cannon",
      name: "AP Shot: Auto-Cannon",
      image: BakugoAttackImage5,
      damage: 51,
      speed: 95,
      cost: 17,
      state: true,
      overdrive: true,
      turnCooldown: 3,
      debuffRequiresHit: true,
      debuff: {
       health: 9,
       defense: 3,
      },
      sacrifice: {
        health: 11,
      },
      description: "A rapid sequence of concentrated piercing blasts.",
    },
    {
      id: "bakugo-machine-gun-turret",
      name: "Machine Gun Turret",
      image: BakugoAttackImage6,
      damage: 55,
      speed: 55,
      cost: 20,
      state: true,
      overdrive: true,
      debuffRequiresHit: true,
      debuff: {
        defense: 6,
      },
      sacrifice: {
        health: 6,
      },
      description: "A sustained barrage of rapid explosions.",
    },
    {
      id: "bakugo-blast-rush-turbo",
      name: "Blast Rush Turbo",
      image: BakugoAttackImage7,
      damage: 32,
      speed: 87,
      cost: 30,
      state: true,
      sacrifice: { health: 3,},
      overdrive: true,
      description: "A high-speed chain of explosive propulsion attacks.",
    },
    {
      id: "bakugo-howitzer-impact",
      name: "Howitzer Impact",
      image: BakugoAttackImage8,
      damage: 78,
      speed: 78,
      cost: 31,
      state: true,
      overdrive: true,
      turnCooldown: 3,
      debuffRequiresHit: true,
      debuff: {
        defense: 9,
      },
      sacrifice: {health: 9,},
      description: "Bakugo spins upward before unleashing a devastating aerial blast.",
    },
    
    
    {
      id: "bakugo-nitro-blitz",
      name: "Nitro Blitz",
      image: BakugoAttackImage9,
      damage: 68,
      speed: 116,
      cost: 52,
      state: true,
      locked: true,
      unlockCost: 650000,
      uses: 1,
      overdrive: true,
      sacrifice: {health: 20},
      description: "Bakugo propels himself forward with successive high-speed explosions before landing a devastating finishing blast.",
    },
    {
      id: "bakugo-point-blank-stun-grenade",
      name: "Point-Blank Stun Grenade",
      image: BakugoAttackImage10,
      damage: 35,
      speed: 90,
      cost: 59,
      state: true,
      locked: true,
      unlockCost: 1200000,
      uses:2,
      overdrive: true,
      debuffRequiresHit: true,
      debuff: {
        defense: 4,
      },
      sacrifice: { health: 13,},
      stun: { type: "random", amount: 4, duration: 2 },
      stunRequiresHit: true,
      description: "Bakugo detonates a Stun Grenade at point-blank range, blinding and briefly immobilizing his target.",
    },
    {
      id: "bakugo-land-mine-blast",
      name: "Land Mine Blast",
      image: BakugoAttackImage11,
      damage: 76,
      speed: 58,
      cost: 61,
      state: true,
      locked: true,
      unlockCost: 500000,
      uses: 3,
      overdrive: true,
      debuff: {health: 30,},
      description: "Bakugo plants his Grenadier Bracer against the ground and releases a massive explosion that blasts away nearby obstacles.",
    },
  ],
};

export default Bakugo;
