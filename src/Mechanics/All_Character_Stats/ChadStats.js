import ChadImage from "../../assets/img/Chad.jpeg";

import HeavyBlow from "../../assets/img/Attack_IMAGES/HeavyBlow.jpeg";
import GiantArmSmash from "../../assets/img/Attack_IMAGES/ChadArm.jpeg";
import ElDirecto from "../../assets/img/Attack_IMAGES/ElDirecto.jpeg";
import LaMuerte from "../../assets/img/Attack_IMAGES/LaMuerte.jpeg";
import RuptureImpact from "../../assets/img/Attack_IMAGES/ElDirecto.jpeg";
import GiantArmCrush from "../../assets/img/Attack_IMAGES/ChadArm.jpeg";
import BrutalSmash from "../../assets/img/Attack_IMAGES/HeavyBlow.jpeg";





const Chad = {
  name: "Yasutora Sado",
  image: ChadImage,

  slot: 4, // Maximum attacks this character can equip.

  health: 120,
  mana: 85,
  maximumMana: 85,
  manaRegen: 40,
  cooldown: 3,
  maximumCooldown: 3,
  recovery: 1,
  agility: 13,
  defense: {
    amount: 84,
    active: true,
  },

  attacks: [
  {
    name: "Heavy Blow",
    image: HeavyBlow,
    damage: 140,
    speed: 30,
    cost: 9,
    state: true,
    buff: {
      defense: 3,
    },
  },

  {
    name: "Giant Arm Smash",
    image: GiantArmSmash,
    damage: 120,
    speed: 20,
    cost: 12,
    state: true,
    buff: {
      cooldown: 1,
    },
  },

  {
    name: "El Directo",
    image: ElDirecto,
    damage: 160,
    speed: 40,
    cost: 17,
    state: true,
  },

  {
    id: "chad-brazo-rupture",
    name: "Brazo Derecha: Rupture Impact",
    image: RuptureImpact,
    damage: 185,
    speed: 32,
    cost: 19,
    state: true,
    turnCooldown: 2,
    buff: { defense: 5 },
    description: "Chad concentrates his power into a crushing right-arm strike.",
  },
  {
    id: "chad-izquierda-crush",
    name: "Brazo Izquierda: Crushing Descent",
    image: GiantArmCrush,
    damage: 205,
    speed: 24,
    cost: 23,
    state: true,
    turnCooldown: 3,
    debuff: { agility: 5 },
    description: "A brutal downward blow that overwhelms the opponent's footing.",
  },
  {
    id: "chad-brutal-smash",
    name: "Giant Arm: Brutal Smash",
    image: BrutalSmash,
    damage: 170,
    speed: 38,
    cost: 16,
    state: true,
    buff: { defense: 4 },
    description: "A powerful, direct smash that lets Chad hold his ground.",
  },
  {
    name: "La Muerte",
      locked: true,
      unlockCost: 5070000,
    image: LaMuerte,
    damage: 250,
    speed: 35,
    turnCooldown: 3,
    cost: 45,
    state: true,
    buff: {
      defense: 20,
      maximumCooldown: 5,
      cooldown: 5,
      recovery: 1,
    },
  },


],
};

export default Chad;