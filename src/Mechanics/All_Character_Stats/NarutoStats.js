import NarutoArenaImage from "../../assets/img/Naruto.png";

import Attack1 from "../../assets/img/Attack_IMAGES/Rasengan.jpeg";
import Attack2 from "../../assets/img/Attack_IMAGES/Multiple Shadow Clone Jutsu.png";
import Attack3 from "../../assets/img/Attack_IMAGES/Wind Style: Rasenshuriken.jpeg";
import Attack4 from "../../assets/img/Attack_IMAGES/NarutoSageMode.webp";
import Attack5 from "../../assets/img/Attack_IMAGES/Tailed Beast Bomb Rasenshuriken.jpeg";
import BigBallRasenganImage from "../../assets/img/Attack_IMAGES/Big Ball Rasengan.jpeg";
import Attack7 from "../../assets/img/Attack_IMAGES/Kunai Throw.jpg";

// Canonical combo artwork is linked directly so no manual asset download is needed.
const UzumakiBarrageImage =
  "https://static.wikia.nocookie.net/naruto/images/b/b5/Uzumakirendan.png/revision/latest/scale-to-width-down/1200?cb=20240908054437";
const NewUzumakiBarrageImage =
  "https://www.cultture.com/pics/2022/07/10-jutsu-que-naruto-conoce-pero-nunca-utiliza-3.webp";
const TwoThousandComboImage =
  "https://cmsapi-frontend.naruto-official.com/site/api/naruto/Image/get?path=%2Fnaruto%2Fimport%2Fen%2Fcomics%2Fnaruto%2F15%2F4.jpg";
const RegionBarrageImage =
  "https://cmsapi-frontend.naruto-official.com/site/api/naruto/Image/get?path=%2Fnaruto%2Fjp%2Fnews%2F2022%2F12%2F09%2FmYlumMz71k0J3NtH%2F086.jpg";

const Naruto = {
  name: "Naruto Uzumaki",
  image: NarutoArenaImage,

  slot: 6, // Maximum attacks this character can equip.

  health: 140,
  mana: 175,
  maximumMana: 175,
  manaRegen: 69,
  cooldown: 3,
  maximumCooldown: 3,
  recovery: 1,
  agility: 55,
  defense: {
    amount: 45,
    active: true,
  },

  attacks: [
    {
      id: "-kunai-throw",
      name: "Kunai Throw",
      image: Attack7,
      description: "Throws a kunai at the opponent with quick precision.",
      damage: 30,
      speed: 40,
      cost: 3,
      state: true,
    },
    {
      name: "Rasengan",
      image: Attack1,
      damage: 45,
      speed: 30,
      cost: 15,
      state: true,
      debuff: {
        maximumCooldown: 1,
        manaRegen: 5,
        maximumMana: 9,
      },
      stun: {
        type: "random",
        amount: 2,
        duration: 1,
      },
      stunRequiresHit: true,
    },
    {
      name: "Multiple Shadow Clone Jutsu",
      image: Attack2,
      damage: 35,
      speed: 73,
      cost: 15,
      state: true,
      turnCooldown: 5,
      duration: 3,
      charactermodifiers: {
        cooldown: {
          amount: 7,
         },
         maximumCooldown: {
          amount: 7,
         },
         recovery: {
         amount: 1,
        },
      }
    },
    {
      name: "Wind Style: Rasenshuriken",
      image: Attack3,
      damage: 65,
      speed: 40,
      turnCooldown: 2,
      cost: 50,
      state: true,
      debuff: {
        maximumHealth: 40,
        defense: 20,
        agility: 13,
        maximumCooldown: 2,
      },
      stun: {
        type: "all",
        duration: 1,
      },
     
    },
    {
      name: "Sage Mode",
      locked: true,
      unlockCost: 250000,
      image: Attack4,
      damage: 0,
      speed: 0,
      cost: 60,
      turnCooldown: 5,
      state: true,
      buff: {
        agility: 30,
        mana: 160,
        defense: 40,
      },
    },
    {
      name: "Tailed Beast Bomb Rasenshuriken",
      locked: true,
      unlockCost: 3700000,
      image: Attack5,
      damage: 145,
      uses: 1,
      speed: 80,
      cost: 117,
      state: true,
      debuff: {
         maximumHealth: 70,
      },
      stun: {
        type: "all",
        duration: 2,
      },
      stunRequiresHit: true,
    },
    {
      id: "naruto-festival-big-ball-rasengan",
      name: "Big Ball Rasengan",
      image: BigBallRasenganImage,
      description: "Naruto forms an enlarged Rasengan, delivering a heavier impact than his standard technique.",
      festivalExclusive: true,
      locked: true,
      damage:90,
      speed: 42,
      cost: 42,
      state: true,
      debuff: {
        maximumCooldown: 2,
        manaRegen: 9,
        maximumMana: 27,
      },
      stun: {
        type: "random",
        amount: 5,
        duration: 1,
      },
    },

    // Combo-focused additions: quick launchers create pressure, while the
    // heavier clone barrages are finishers rather than repeated free damage.
    {
      id: "naruto-uzumaki-barrage", // potential bleed buff
      name: "Naruto Uzumaki Barrage",
      image: UzumakiBarrageImage,
      description: "Shadow clones launch the opponent into the air before Naruto follows with a spinning heel-drop finisher.",
      damage: 44,
      speed: 76,
      cost: 18,
      turnCooldown: 2,
      state: true,
      debuff: {
        agility: 8,
        defense: 8,
      },
    },
    {
      id: "new-naruto-uzumaki-barrage",
      name: "New Naruto Uzumaki Barrage",
      image: NewUzumakiBarrageImage,
      description: "Two clones chain an opening kick and uppercut into Naruto's assisted finishing kick.",
      damage: 42,
      speed: 70,
      cost: 25,
      turnCooldown: 1,
      state: true,
      debuff: {
        cooldown: 1,
        agility: 10,
      },
    },
    {
      id: "naruto-two-thousand-combo", // potential bleed buff
      name: "Naruto Uzumaki Two Thousand Combo",
      image: TwoThousandComboImage,
      description: "Naruto overwhelms the target with a thousand shadow clones and a relentless two-thousand-hit barrage.",
      damage: 62,
      speed: 78,
      cost: 48,
      turnCooldown: 3,
      state: true,
      debuff: {
        defense: 18,
        agility: 12,
      },
      stun: {
        type: "random",
        amount: 2,
        duration: 1,
      },
      stunRequiresHit: true,
    },
    {
      id: "naruto-region-barrage",
      name: "Naruto Region Barrage",
      image: RegionBarrageImage,
      description: "In Six Paths Sage Mode, Naruto surrounds the opponent with clones and overwhelms them from every direction.",
      locked: true,
      unlockCost: 250000,
      damage: 82,
      speed: 64,
      cost: 88,
      uses: 1,
      turnCooldown: 4,
      uses: 3,
      state: true,
      debuff: {
        defense: 42,
        agility: 16,
      },
       stun: {
        type: "random",
        amount: 1,
        duration: 1,
      },
      stunRequiresHit: true,
    },
  ],
};

export default Naruto;
