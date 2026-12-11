import YoruichiArenaImage from "../../assets/img/Yoruichi.png";

import Attack1 from "../../assets/img/Attack_IMAGES/Shunpo_Strike.png";
import Attack2 from "../../assets/img/Attack_IMAGES/Hakuda_Combo.png";
import Attack3 from "../../assets/img/Attack_IMAGES/Shunko:_Lightning_Release.png";
import Attack4 from "../../assets/img/Attack_IMAGES/Raijin_Senkei.png";
import Attack5 from "../../assets/img/Attack_IMAGES/Afterimage_Strike.png";
import Attack6 from "../../assets/img/Attack_IMAGES/Raiju_Senkei.png";
import FlashGodComboImage from "../../assets/img/Attack_IMAGES/Rapid Fists.jpeg";
import ThunderclapStepImage from "../../assets/img/Attack_IMAGES/Afterimage_Strike.png";
import ShunpoBarrageImage from "../../assets/img/Attack_IMAGES/Hakuda_Combo.png";
const Yoruichi = {
  name: "Yoruichi Shihōin",
  image: YoruichiArenaImage,

  slot: 6, // Maximum attacks this character can equip.

  health: 70,
  maximumHealth: 70,

  mana: 88,
  maximumMana: 88,
  manaRegen: 36,

  cooldown: 5,
  maximumCooldown: 5,
  recovery: 2,

  agility: 91,
  defense: {
    amount: 21,
  },

  attacks: [
    {
      name: "Shunpo Strike",
      image: Attack1,
      damage: 18,
      cost: 5,
      speed: 137,
      state: true,
      buffRequiresHit: true,
      buff: {
        agility: 2,
        mana: 10,
        manaRegen: 3,
      },
      // STUN CONFIGURATION
      stun: {
        type: "random", // "selected" | "random" | "all"
        amount: 1, // attacks affected
        duration: 1, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
    },

    {
      name: "Hakuda Combo",
      image: Attack2,
      damage: 28,
      cost: 9,
      speed: 121,
      state: true,
      buffRequiresHit: true,
      buff: {
        agility: 4,
        mana: 34,
        manaRegen: 14,
        cooldown: 1,
      },
    },

    {
      name: "Raijin Senkei",
      image: Attack4,
      damage: 42,
      cost: 20,
      speed: 70,
      state: true,
      buff: {
        agility: 7,
        defense: 3,
        mana: 50,
        manaRegen: 13,
        cooldown: 1,
      },

      debuff: {
        agility: 10,
      },
    },

    {
      name: "Utsusemi: Afterimage Strike",
      image: Attack5,
      damage: 24,
      cost: 24,
      speed: 87,
      state: true,
      buffRequiresHit: true,

      buff: {
        agility: 2,
        cooldown: 1,
        maximumMana: 21,
        Mana: 30,
      },
    },
    {
      name: "Shunko: Raiju Senkei",
      locked: true,
      unlockCost: 500000,
      image: Attack6,
      damage: 35,
      cost: 30,
      speed: 108,
      state: true,
      turnCooldown: 3,
      uses: 3,
      buffRequiresHit: true,

      buff: {
        recovery: 1,
        maximumMana: 21,
        Mana: 20,
      },
    },

    {
      id: "yoruichi-flash-god-combo",
      name: "Flash God: Hakuda Rush",
      image: FlashGodComboImage,
      damage: 36,
      cost: 8,
      speed: 132,
      state: true,
      combo: { hits: 3, damagePerHit: 12 },
      manaRefundPerHitMultiplier: 2,
      description: "A rapid three-hit Hakuda string. Every successful hit restores twice this move's mana cost.",
    },
    {
      id: "yoruichi-thunderclap-step",
      name: "Thunderclap Step",
      image: ThunderclapStepImage,
      damage: 32,
      cost: 10,
      speed: 145,
      state: true,
      combo: { hits: 2, damagePerHit: 16 },
      manaRefundPerHitMultiplier: 2,
      buffRequiresHit: true,
      buff: { agility: 4 },
      description: "A two-strike Shunpo assault. Each successful hit restores twice this move's mana cost.",
    },
    {
      id: "yoruichi-shunpo-barrage",
      name: "Shunpo: Eightfold Barrage",
      image: ShunpoBarrageImage,
      damage: 48,
      cost: 14,
      speed: 118,
      state: true,
      combo: { hits: 4, damagePerHit: 12 },
      manaRefundPerHitMultiplier: 2,
      turnCooldown: 2,
      description: "Four consecutive Hakuda strikes. Each successful hit restores twice this move's mana cost.",
    },
    {
      name: "Shunko: Lightning Release",
      locked: true,
      unlockCost: 1000000,
      image: Attack3,
      damage: 12,
      cost: 37,
      speed: 99,
      state: true,
      buffRequiresHit: true,
      buff: {
        agility: 7,
        mana: 50,
        manaRegen: 9,
      },
      // STUN CONFIGURATION
      stun: {
        type: "all", // "selected" | "random" | "all"
        duration: 1, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
    },
  ],
};

export default Yoruichi;
