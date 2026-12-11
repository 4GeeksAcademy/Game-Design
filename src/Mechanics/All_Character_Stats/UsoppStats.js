import UsoppArenaImage from "../../assets/img/UsoppArena.png";

import ExplodingPineconeImage from "../../assets/img/Attack_IMAGES/ExplodingPinecone.jpeg";
import TabascoStarImage from "../../assets/img/Attack_IMAGES/TabascoStar.jpeg";
import FireBirdStarImage from "../../assets/img/Attack_IMAGES/FireBirdStar.jpeg";
import GasStarImage from "../../assets/img/Attack_IMAGES/GasStar.jpeg";
import FakeHammerImage from "../../assets/img/Attack_IMAGES/FakeHammer.jpeg";
import Attack6 from "../../assets/img/Attack_IMAGES/I-Can't-Go-On-That-Island Disease.gif"

// Direct artwork references for canonical Pop Green techniques.
const GreenStarDevilImage = "https://static.wikia.nocookie.net/onepiece/images/8/8c/Green_Star_Devil.png/revision/latest?cb=20131013193020";
const GreenStarRafflesiaImage = "https://static.wikia.nocookie.net/onepiece/images/5/5d/Green_Star_Rafflesia.png/revision/latest?cb=20131013193020";
const ImpactWolfImage = "https://www.hobbyfanclub.com/web/board/2022/kwgijb0nutybg35n1gcp5720223428764324.jpg";
const SkullBombgrassImage = "https://4.bp.blogspot.com/-xqv0TphBYK8/VbRAGwPr9gI/AAAAAAAAHY0/TEQsXSnbYz8/s1600/Bamboo_javelin.png";

const Usopp = {
  name: "Ussop",
  image: UsoppArenaImage,

  slot: 6, // Maximum attacks this character can equip.

  health: 100,
  mana: 77,
  maximumMana: 77,
  manaRegen: 44,
  cooldown: 4,
  maximumCooldown: 4,
  recovery: 1,
  agility: 55,
  defense: {
    amount: 21,
    active: true,
  },

  attacks: [
    
    {
    name: "Fake Hammer",
    locked: true,
    unlockCost: 5000,
    image: FakeHammerImage,
    turnCooldown: 3,
    damage: 1,
    speed: 50,
    cost: 1,
    state: true,
    debuff: {
      defense: 10,
      agility: 10,
      cooldown: 2,
      maximumCooldown: 2,
      mana: 50,
    },
    // STUN CONFIGURATION
      stun: {
        type: "all", 
        duration: 1, 
      },

      // Only apply stun if the attack successfully hits.
      stunRequiresHit: true,
  },
{
    name: "I-Can't-Go-On-That-Island Disease",
    locked: true,
    unlockCost: 4000,
    image: Attack6,
    damage: 0,
    speed: 0,
    cost: 14,
    turnCooldown: 3,
    duration: 1,
    state: true,
    buff: {
      mana: 40,
      cooldown: 3,
      maximumCooldown: 3,
      manaRegen: 15,
    },
    characterModifiers: {
      agility: {
        multiplier: 1.4,
        amount: 40,
      }
    }
  },
  {
    name: "Green Star: Exploding Pinecone",
    image: ExplodingPineconeImage,
    damage: 15,
    speed: 65,
    cost: 8,
    state: true,
    debuff: {
      health: 10,
      agility: 5,
      defense: 3,
    },
  },

  {
    name: "Tabasco Star",
    image: TabascoStarImage,
    damage: 10,
    speed: 65,
    cost: 10,
    state: true,
     poison: {
        stacks: 1,
        damagePerStack: 5,
      },
    debuff: {
      health: 3,
      mana: 10,
    },
  },

  {
    name: "Fire Bird Star",
    image: FireBirdStarImage,
    damage: 60,
    speed: 80,
    cost: 20,
    debuffRequiresHit: true,
    state: true,
    debuff: {
      defense: 10,
      cooldown: 1,
    },
  },

  {
    name: "Green Star: Gas Star",
      locked: true,
      unlockCost: 50000,
    image: GasStarImage,
    damage: 20,
    speed: 47,
    cost: 15,
    state: true,
    poison: {
      stacks: 5,
      damagePerStack: 4,
    },
    
  },
    {
      id: "usopp-green-star-devil",
      name: "Green Star: Devil",
      image: GreenStarDevilImage,
      description: "A carnivorous Pop Green clamps down on the target and binds them with vines.",
      damage: 32,
      speed: 78,
      cost: 16,
      turnCooldown: 2,
      state: true,
      debuff: { recovery: 1, agility: 8, defense: 6 },
    },
    {
      id: "usopp-green-star-rafflesia",
      name: "Green Star: Rafflesia",
      image: GreenStarRafflesiaImage,
      description: "A foul-smelling flower disrupts the opponent's senses, slowing recovery and weakening their aim.",
      damage: 8,
      speed: 65,
      cost: 9,
      turnCooldown: 2,
      state: true,
      poison: {
        stacks: 2,
        damagePerStack: 3,
      },
      debuff: { recovery: 2, agility: 12, manaRegen: 8 },
    },
    {
      id: "usopp-impact-wolf",
      name: "Green Star: Impact Wolf",
      image: ImpactWolfImage,
      description: "A wolf-shaped shockwave crashes into the opponent, rattling their guard and interrupting their rhythm.",
      damage: 48,
      speed: 65,
      cost: 22,
      state: true,
      debuff: { defense: 14, cooldown: 1, recovery: 2 },
    },
    {
      id: "usopp-skull-bombgrass",
      name: "Green Star: Skull Bombgrass",
      image: SkullBombgrassImage,
      description: "An explosive Pop Green erupts in a skull-shaped blast, leaving the opponent off-balance and unable to recover cleanly.",
      damage: 50,
      speed: 65,
      cost: 25,
      state: true,
      debuff: { health: 30, defense: 10, recovery: 3 },
    },
  ],
};

export default Usopp;
