import OchacoArenaImage from "../../assets/img/Ochaco.png";

import Attack1 from "../../assets/img/Attack_IMAGES/Zero Gravity.jpeg";
import Attack2 from "../../assets/img/Attack_IMAGES/Release!.png";
import Attack3 from "../../assets/img/Attack_IMAGES/Gunhead Martial Arts.jpeg";
import Attack4 from "../../assets/img/Attack_IMAGES/Meteor Fafrotskies.jpeg";
import Attack5 from "../../assets/img/Attack_IMAGES/Zero Gravity: Floating Combo.jpeg";

// Direct image links keep new attack artwork easy to add without manual downloads.
const CometHomeRunImage = "https://renote.net/files/blobs/proxy/eyJfcmFpbHMiOnsiZGF0YSI6MjQ3MjkzOSwicHVyIjoiYmxvYl9pZCJ9fQ%3D%3D--2237192515e1ef796175683afbbfa65febac446c/A24A3C35-212C-4B0D-BDA5-956C2B56B769.jpeg";
const GravityPlusImage = "https://image.p-c2-x.abema-tv.com/image/programs/19-15_s2_p32/thumb002.png?background=000000&fit=fill&height=432&quality=75&version=1728989987&width=768";
const SpacewalkImage = "https://www.cultture.com/pics/2024/12/10-best-quirks-in-my-hero-academia-season-7-that-arent-one-for-all-9.webp";
const ZeroSatellitesImage = "https://vignette.wikia.nocookie.net/bokunoheroacademia/images/9/9a/Ochaco_restrains_students.png/revision/latest?cb=20200111063828&path-prefix=es";

const Ochaco = {
  name: "Ochaco Uraraka",
  image: OchacoArenaImage,

  slot: 6, // Expanded six-attack loadout for Ochaco’s bait-and-punish playstyle.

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
      id: "ochaco-comet-home-run",
      name: "Comet Home Run",
      image: CometHomeRunImage,
      locked: true,
      unlockCost: 450000,
      description: "Ochaco swings a weightless pillar, sending a storm of debris at her opponent. Blocking still leaves their guard exposed.",
      damage: 88,
      speed: 60,
      cost: 26,
      uses: 4,
      state: true,
      debuff: { defense: 13, agility: 9, maximumHealth: 10, cooldown: 2, recovery: 1,},
       // STUN CONFIGURATION
      stun: {
        type: "all", // "selected" | "random" | "all"
        duration: 1, // how long it will last
      },

    },

    {
      id: "ochaco-gravity-plus",
      name: "Gravity Plus",
      image: GravityPlusImage,
      description: "Ochaco closes in with Gunhead Martial Arts and turns the opponent’s resistance into a throw.",
      damage: 56,
      speed: 62,
      cost: 17,
      turnCooldown: 1,
      state: true,
      debuff: { defense: 14, cooldown: 1,  manaRegen: 11, recovery: 1 },
    },

    {
      id: "ochaco-spacewalk",
      name: "Spacewalk",
      image: SpacewalkImage,
      description: "Ochaco reels herself forward with her grappling hooks while using Zero Gravity to gain momentum.",
      damage: 22,
      speed: 69,
      cost: 12,
      state: true,
      buff: { agility: 10 },
      debuff: { agility: 12, defense: 12, cooldown: 1, },
    },

    {
      id: "ochaco-zero-satellites",
      name: "Zero Satellites",
      image: ZeroSatellitesImage,
      description: "Ochaco launches nearby weightless debris at close range, punishing opponents who try to hold their ground.",
      locked: true,
      unlockCost: 18000,
      damage: 36,
      speed: 58,
      cost: 29,
      turnCooldown: 3,
      state: true,
      debuff: { defense: 16, agility: 10, cooldown: 1 },
    },

    {
      name: "Zero Gravity",
      image: Attack1,
      damage: 15,
      speed: 48,
      cost: 8,
      state: true,
      turnCooldown: 1,
      debuff: {
        agility: 30,
        defense: 30,
        cooldown: 1,
      },
    },

    {
      name: "Release!",
      image: Attack2,
      damage: 35,
      speed: 75,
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
      damage: 55,
      speed: 67,
      cost: 17,
      state: true,
      buff:{
        mana: 40,
      },

      debuff: {
        defense: 8, cooldown: 1,
      },
    },

    

    {
      name: "Zero Gravity: Floating Combo",
      locked: true,
      unlockCost: 300000,
      image: Attack5,
      turnCooldown: 4,
      damage: 45,
      speed: 72,
      cost: 23,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        defense: 45,
        agility: 45,
        cooldown: 2,
        maximumCooldown: 2,
        recovery: 2,
      },
    },

    {
      name: "Meteor Fafrotskies",
      locked: true,
      unlockCost: 100000,
      image: Attack4,
      damage: 99,
      speed: 124,
      cost: 40,
     sacrifice: {
        health: 20,
      },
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