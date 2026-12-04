// Shizune — medical-ninja specialist.
import ShizuneImage from "../../assets/img/Shizune.png";

import PoisonMistImage from "../../assets/img/Attack_IMAGES/Poison Mist.jpeg";
import PreparedNeedleShotImage from "../../assets/img/Attack_IMAGES/Prepared Needle Shot.jpeg";
import PoisonedSenbonBarrageImage from "../../assets/img/Attack_IMAGES/Poisoned Senbon Barrage.jpeg";
import HiddenNeedleTechniqueImage from "../../assets/img/Attack_IMAGES/Hidden Needle Technique.jpeg";
import PoisonInjectionImage from "../../assets/img/Attack_IMAGES/Poison Injection.jpeg";
import ToxicKunaiImage from "../../assets/img/Attack_IMAGES/Kunai Throw.jpg";
import ShadowCloneFeintImage from "../../assets/img/Attack_IMAGES/Shadow Clone Feint.jpeg";
import ConcentratedPoisonMistImage from "../../assets/img/Attack_IMAGES/Concentrated Poison Mist.jpeg";
import MysticalPalmTechniqueImage from "../../assets/img/Attack_IMAGES/Shizune's Mystical Palm Technique.jpeg";
import HealingResuscitationImage from "../../assets/img/Attack_IMAGES/Healing Resuscitation Regeneration Technique.jpeg";
import AntidoteTreatmentImage from "../../assets/img/Attack_IMAGES/Antidote Treatment.jpeg";

const Shizune = {
  name: "Shizune",
  image: ShizuneImage,

  slot: 9,

  health: 80,
  maximumHealth: 80,

  mana: 95,
  maximumMana: 95,
  manaRegen: 47,

  defense: {
    amount: 35,
    active: true,
  },

  agility: 41,

  cooldown: 3,
  maximumCooldown: 3,

  recovery: 1,

  // Shizune is immune to poison, including poison stacks from other fighters.
  poisonImmune: true,

  attacks: [

     {
      id: "shizune-prepared-needle-shot",
      name: "Prepared Needle Shot",
      image: PreparedNeedleShotImage,
      description: "Shizune fires a precisely aimed senbon needle coated with a mild toxin.",
      damage: 8,
      speed: 52,
      cost: 7,
      state: true,
      poison: { stacks: 1, damagePerStack: 7 },
      poisonRequiresHit: true,
    },
    {
      id: "shizune-poison-mist",
      name: "Poison Mist",
      image: PoisonMistImage,
      description: "Shizune releases a poisonous cloud that gradually weakens the opponent.",
      damage: 0,
      speed: 45,
      cost: 11,
      turnCooldown: 2,
      state: true,
      poison: { stacks: 3, damagePerStack: 4 },
    },
{
      id: "shizune-hidden-needle-technique",
      name: "Hidden Needle Technique",
      image: HiddenNeedleTechniqueImage,
      description: "Shizune launches concealed senbon with exceptional speed and accuracy.",
      damage: 24,
      speed: 52,
      cost: 12,
      
      state: true,
      poison: { stacks: 3, damagePerStack: 7 },
      poisonRequiresHit: true,
    },
   
    
    
    {
      id: "shizune-poison-injection",
      name: "Poison Injection",
      image: PoisonInjectionImage,
      description: "Shizune closes the distance and injects a concentrated toxin with a senbon.",
      damage: 20,
      speed: 12,
      cost: 13,
      locked: true,
      unlockCost: 25000,
      state: true,
      poison: { stacks: 1, damagePerStack: 10 },
      poisonRequiresHit: true,
    },
    {
      id: "shizune-toxic-kunai",
      name: "Toxic Kunai",
      image: ToxicKunaiImage,
      description: "A poisoned kunai strikes with enough force to leave a lasting toxin.",
      damage: 30,
      speed: 40,
      cost: 22,
      locked: true,
      unlockCost: 20000,
      state: true,
      poison: { stacks: 1, damagePerStack: 5 },
      poisonRequiresHit: true,
    },
    {
      id: "shizune-mystical-palm-technique",
      name: "Mystical Palm Technique",
      image: MysticalPalmTechniqueImage,
      description: "Shizune channels medical chakra into a controlled burst of restorative energy.",
      damage: 0,
      speed: 0,
      cost: 22,
      turnCooldown: 2,
      state: true,
      heal: {
        amount: 42,
        target: "selected",
      },
      buff: { health: 30, }

    },
    {
      id: "shizune-antidote-treatment",
      name: "Antidote Treatment",
      image: AntidoteTreatmentImage,
      description: "Shizune administers an antidote, restoring health while cleansing poison and temporary debuffs.",
      damage: 0,
      speed: 18,
      cost: 28,
      uses: 1,
      state: true,
      heal: {
        amount: 12,
        target: "selected",
      },
      buff: { health: 20, },
      cleanse: {
        poison: true,
        debuffs: true,
      },
    },
    {
      id: "shizune-poisoned-senbon-barrage",
      name: "Poisoned Senbon Barrage",
      image: PoisonedSenbonBarrageImage,
      description: "A rapid barrage of poisoned senbon needles overwhelms the opponent.",
      damage: 40,
      speed: 69,
      cost: 30,
      
      locked: true,
      unlockCost: 15000,
      state: true,
      poison: { stacks: 5, damagePerStack: 7 },
      poisonRequiresHit: true,
    },
    {
      id: "shizune-concentrated-poison-mist",
      name: "Concentrated Poison Mist",
      image: ConcentratedPoisonMistImage,
      description: "Shizune releases a dense, highly concentrated cloud carrying a potent toxin.",
      damage: 12,
      speed: 90,
      cost: 33,
      turnCooldown: 4,
      locked: true,
      unlockCost: 50000,
      state: true,
      poison: { stacks: 4, damagePerStack: 8 },
      // poisonRequiresHit: true,
    },
    {
      id: "shizune-shadow-clone-feint",
      name: "Shadow Clone Feint",
      image: ShadowCloneFeintImage,
      description: "Shizune uses a clone feint to create an opening for a clean follow-up strike.",
      damage: 0,
      speed: 40,
      cost: 45,
      turnCooldown: 4,
      locked: true,
      unlockCost: 18000,
      buff: {
        cooldown: 4,
        maximumCooldown: 4,
      },
      debuff: {
        cooldown: 2
      },
      state: true,
    },
    
    
    {
      id: "shizune-healing-resuscitation-regeneration",
      name: "Healing Resuscitation Regeneration Technique",
      image: HealingResuscitationImage,
      description: "Shizune performs an advanced medical technique to restore a large amount of health.",
      damage: 0,
      speed: 0,
      cost: 38,
      turnCooldown: 5,
      locked: true,
      unlockCost: 40000,
      state: true,
      heal: {
        amount: 80,
        target: "selected",
      },
      
    },
    
  ],
};

export default Shizune;
