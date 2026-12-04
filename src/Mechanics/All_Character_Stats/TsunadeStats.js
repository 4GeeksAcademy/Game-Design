import TsunadeArenaImage from "../../assets/img/Tsunade.png";

import StrengthSealImage from "../../assets/img/Attack_IMAGES/Strength of a Hundred Seal.jpeg";
import ChakraPunchImage from "../../assets/img/Attack_IMAGES/Chakra Enhanced Punch.jpeg";
import HeavenlyFootImage from "../../assets/img/Attack_IMAGES/Heavenly Foot of Pain.jpeg";
import AcidSprayImage from "../../assets/img/Attack_IMAGES/Katsuyu- Acid Spray.jpeg";
import UppercutImage from "../../assets/img/Attack_IMAGES/Chakra-Enhanced Uppercut.jpeg";
import EarthbreakerImage from "../../assets/img/Attack_IMAGES/Earthbreaker Slam.jpeg";
import MysticalPalmImage from "../../assets/img/Attack_IMAGES/Mystical Palm Technique.jpeg";
import NetworkHealingImage from "../../assets/img/Attack_IMAGES/Immense Network Healing.jpeg";
import CreationRebirthImage from "../../assets/img/Attack_IMAGES/Creation Rebirth.jpeg";

const Tsunade = {
  name: "Tsunade",
  image: TsunadeArenaImage,

  slot: 9,

  health: 250,
  maximumHealth: 250,

  mana: 190,
  maximumMana: 190,
  manaRegen: 62,

  defense: {
    amount: 61,
    active: true,
  },

  agility: 30,

  cooldown: 3,
  maximumCooldown: 3,

  recovery: 1,

  attacks: [

    {
      name: "Strength of a Hundred Seal",
      image: StrengthSealImage,
      description:
        "Tsunade releases stored chakra from her forehead seal, empowering her body and reinforcing her defenses.",
      damage: 0,
      speed: 0,
      cost: 0,
      turnCooldown: 4,
      uses:1,
      state: true,
      buff: {
        defense: 18,
        mana: 190,
      },
        duration: 1, // this modifies the attackModifiers and characterModifiers where it temporarily increases/decreases the stats for each attack applied.
      // Not to be confused with turnCooldown where it disables the attack after use.

      attackModifiers: {
        targetAttackIds: null, // or attack id
        stats: {
          damage: {
            multiplier: 1.4, 
          },
          
        },
      },

      
    },
    {
      name: "Chakra Enhanced Punch",
      image: ChakraPunchImage,
      description:
        "Tsunade focuses chakra into her fist and releases it at the moment of impact, delivering a devastating close-range blow.",
      damage: 130,
      speed: 32,
      cost: 28,
      state: true,
    },
    {
      name: "Heavenly Foot of Pain",
      image: HeavenlyFootImage,
      description:
        "Tsunade channels chakra into her leg and smashes the ground with tremendous force.",
      damage: 158,
      speed: 27,
      cost: 34,
      turnCooldown: 2,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        agility: 8,
      },
    },
    {
      name: "Katsuyu: Acid Spray",
      image: AcidSprayImage,
      description:
        "Tsunade summons Katsuyu, who spits a stream of highly corrosive acid at the opponent.",
      damage: 46,
      speed: 58,
      cost: 42,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        health: 20,
        defense: 10,
      },
    },
    {
      name: "Chakra-Enhanced Uppercut",
      image: UppercutImage,
      description:
        "Tsunade concentrates chakra into a powerful upward strike, launching the opponent with her immense physical strength.",
      damage: 140,
      speed: 34,
      cost: 26,
      state: true,
    },
    {
      name: "Earthbreaker Slam",
      image: EarthbreakerImage,
      description:
        "Tsunade drives a chakra-powered punch into the ground, sending a destructive shock through the battlefield.",
      damage: 64,
      speed: 22,
      cost: 40,
      turnCooldown: 3,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        agility: 10,
      },
       stun: {
        type: "random", 
        amount: 3, 
        duration: 1, // how long it will last
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
    },
   
    {
      name: "Mystical Palm Technique",
      image: MysticalPalmImage,
      description:
        "Tsunade uses precise medical chakra to rapidly heal one selected ally.",
      damage: 0,
      speed: 0,
      cost: 74,
      state: true,
      turnCooldown: 3,
      heal: {
        amount: 48,
        target: "selected",
      },
    },
    {
      name: "Katsuyu: Immense Network Healing",
      image: NetworkHealingImage,
      locked: true,
      unlockCost: 70000,
      description:
        "Tsunade summons Katsuyu to distribute medical chakra and heal the entire allied team.",
      damage: 0,
      speed: 0,
      cost: 72,
      turnCooldown: 3,
      state: true,
      uses: 1,
      buff: {
        mana: 12,
      },
      heal: {
        amount: 52,
        target: "all",
      },
    },
    
    {
      name: "Creation Rebirth",
      image: CreationRebirthImage,
      locked: true,
      unlockCost: 250000,
      description:
        "Tsunade releases the chakra stored in her Strength of a Hundred Seal to regenerate severe injuries.",
      damage: 0,
      speed: 0,
      cost: 0,
      uses: 1,
      turnCooldown: 5,
      state: true,
      heal: {
        amount: 0,
        target: "self",
      },
      regeneration: {
        amount: 190,
        duration: 3, // Total healing ticks, including the immediate activation tick.
        onExpireDebuff: {
          // Add stat reductions here; values are positive and are subtracted when the effect expires.
          // Example: { defense: 20, agility: 10, manaRegen: 15 }
        },
      },
       attackModifiers: {
        targetAttackIds: null, // or attack id
        stats: {
          damage: {
            multiplier: 1.5,
            amount: 20, 
          },
          
        },
      },

      
    },
  ],
};

export default Tsunade;
