import LuffyArenaImage from "../../assets/img/Luffy.png";

import Attack2 from "../../assets/img/Attack_IMAGES/third gear.jpeg";
import Attack1 from "../../assets/img/Attack_IMAGES/Second Gear.jpeg";
import Attack3 from "../../assets/img/Attack_IMAGES/gum gum pistol.jpeg";
import Attack4 from "../../assets/img/Attack_IMAGES/Gum Gum gatling.jpeg";
import Attack5 from "../../assets/img/Attack_IMAGES/gum gum bazooka.jpeg";
import Attack6 from "../../assets/img/Attack_IMAGES/gum gum red halk.jpeg";
import ArmamentHakiImage from "../../assets/img/Attack_IMAGES/luffy's armament haki.jpeg";
import ObservationHakiImage from "../../assets/img/Attack_IMAGES/luffy's observation haki.jpeg";
import ConquerorsHakiImage from "../../assets/img/Attack_IMAGES/luffy's conqueror's haki.jpeg";
import ElephantGunImage from "../../assets/img/Attack_IMAGES/Elephant Gun.jpeg"

const Luffy = {
  name: "Monkey D. Luffy",
  image: LuffyArenaImage,

  slot: 6, // Maximum attacks this character can equip.

  health: 160,
  mana: 130,
  maximumMana: 130,
  manaRegen: 55,
  cooldown: 4,
  maximumCooldown: 4,
  recovery: 1,
  agility: 45,
  defense: {
    amount: 42,
    active: true,
  },

  attacks: [
    {
      name: "Second Gear",
      image: Attack1,
      damage: 0,
      speed: 0,
      cost: 15,
      turnCooldown: 5,
      uses: 2,
      sacrifice: {
        health: 5,
      },
      state: true,
      buff: {
        agility: 23,
        mana: 70,
      },
    },
    {
      id: "luffy-third-gear",
      name: "Third Gear",
      image: Attack2,
      damage: 0,
      speed: 0,
      cost: 30,
      state: true,
      uses: 4,
      turnCooldown: 3,
      duration: 3,

      attackModifiers: {
        targetAttackIds: null,
        stats: {
          damage: {
            multiplier: 1.8, 
          },
          speed: {
            multiplier: 0.75,
          },
          cost: {
            multiplier: 1.3,

            
          },
        },
      },

      characterModifiers: {
        agility: {
          multiplier: 0.6,
        },
        defense: {
          multiplier: 1.15,
          amount: 10,
        },
        manaRegen: {
          multiplier: 0.8,
        },
      },
    },

    {
      id: "Gum-Gum Pistol",
      name: "Gum-Gum Pistol",
      image: Attack3,
      damage: 35,
      speed: 61,
      cost: 15,
      state: true,
    },
    {
      id: "Gum-Gum Gatling",
      name: "Gum-Gum Gatling",
      image: Attack4,
      damage: 44,
      speed: 55,
      cost: 20,
      state: true,
    },
    {
      id: "Gum-Gum Bazooka",
      name: "Gum-Gum Bazooka",
      image: Attack5,
      damage: 77,
      speed: 25,
      cost: 30,
      state: true,
    },
    {
      id: "Gum-Gum Red Hawk",
      name: "Gum-Gum Red Hawk",
      locked: true,
      unlockCost: 7000,
      image: Attack6,
      damage: 88,
      speed: 67,
      cost: 40,
      state: true,
      buff: {
        agility: 8,
      },
    },
    {
      id: "luffy-haki-armament",
      name: "Armament Haki",
      image: ArmamentHakiImage,
      description: "Luffy hardens his body and fists with Armament Haki, strengthening his strikes and guarding.",
      damage: 0,
      speed: 0,
      cost: 28,
      turnCooldown: 4,
      duration: 3,
      state: true,
      buff: { defense: 15 },
      attackModifiers: {
        targetAttackIds: null,
        stats: { damage: { multiplier: 1.35 } },
      },
    },
    {
      id: "luffy-haki-observation",
      name: "Observation Haki",
      image: ObservationHakiImage,
      description: "Luffy sharpens his perception to read attacks before they happen, greatly improving his movement and recovery.",
      damage: 0,
      speed: 0,
      cost: 30,
      turnCooldown: 3,
      duration: 1,
      state: true,
      characterModifiers: {
        agility: {
          multiplier: 1.1,
          agility: 25,
        },
        recovery: {
         amount: 1,
        },

         maximumCooldown: {
          amount: 5,
         },
         cooldown: {
          amount: 5,
         }
      },
    },
    {
      id: "luffy-haki-conquerors",
      name: "Conqueror's Haki",
      image: ConquerorsHakiImage,
      description: "Luffy releases an overwhelming wave of kingly ambition. Weaker opponents can be overwhelmed and briefly stunned.",
      damage: 0,
      speed: 70,
      cost: 45,
      turnCooldown: 5,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        recovery: 1,
        cooldown: 3,
      },
      stun: {
        type: "all",
        duration: 1,
      },
      stunRequiresHit: true,
    },
    {
      id: "luffy-festival-elephant-gun",
      name: "Gum-Gum Elephant Gun",
      image: ElephantGunImage,
      description: "Luffy enlarges and hardens his arm with Haki before delivering a crushing punch.",
      festivalExclusive: true,
      locked: true,
      damage: 110,
      speed: 45,
      cost: 45,
      turnCooldown: 3,
      state: true,
    },
  ],
};

export default Luffy;
