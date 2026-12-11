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
      description: "Ochaco swings a weightless pillar, sending a storm of debris at her opponent. Blocking still leaves their guard exposed.",
      damage: 28,
      speed: 70,
      cost: 20,
      turnCooldown: 2,
      state: true,
      debuff: { defense: 10, agility: 8 },
    },

    {
      id: "ochaco-gravity-plus",
      name: "Gravity Plus",
      image: GravityPlusImage,
      description: "Ochaco closes in with Gunhead Martial Arts and turns the opponent’s resistance into a throw.",
      damage: 22,
      speed: 72,
      cost: 17,
      turnCooldown: 1,
      state: true,
      debuff: { defense: 14, cooldown: 1, recovery: 1 },
    },

    {
      id: "ochaco-spacewalk",
      name: "Spacewalk",
      image: SpacewalkImage,
      description: "Ochaco reels herself forward with her grappling hooks while using Zero Gravity to gain momentum.",
      damage: 18,
      speed: 78,
      cost: 22,
      turnCooldown: 2,
      state: true,
      buff: { agility: 10 },
      debuff: { agility: 12, defense: 6 },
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