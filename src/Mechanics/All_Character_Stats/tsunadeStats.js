const Tsunade = {
  name: "Tsunade",
  image: null, // Add the Tsunade character artwork when the asset is ready.

  slot: 9,

  health: 250,
  maximumHealth: 250,

  mana: 190,
  maximumMana: 190,
  manaRegen: 62,

  defense: {
    amount: 40,
    active: true,
  },

  agility: 20,

  cooldown: 3,
  maximumCooldown: 3,

  recovery: 1,

  attacks: [
    {
      name: "Chakra Enhanced Strength",
      description:
        "Tsunade focuses chakra into her fist and releases it at the moment of impact, delivering a devastating close-range blow.",
      damage: 42,
      speed: 32,
      cost: 18,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        defense: 8,
      },
    },
    {
      name: "Heavenly Foot of Pain",
      description:
        "Tsunade channels chakra into her leg and smashes the ground with tremendous force.",
      damage: 58,
      speed: 24,
      cost: 30,
      turnCooldown: 2,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        agility: 8,
      },
    },
    {
      name: "Katsuyu: Acid Spray",
      description:
        "Tsunade summons Katsuyu, who spits a stream of highly corrosive acid at the opponent.",
      damage: 46,
      speed: 38,
      cost: 32,
      state: true,
      debuffRequiresHit: true,
      debuff: {
        defense: 10,
      },
    },
    {
      name: "Chakra-Enhanced Uppercut",
      description:
        "Tsunade concentrates chakra into a powerful upward strike, launching the opponent with her immense physical strength.",
      damage: 50,
      speed: 34,
      cost: 26,
      state: true,
    },
    {
      name: "Earthbreaker Slam",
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
    },
    {
      name: "Mystical Palm Technique",
      description:
        "Tsunade uses precise medical chakra to rapidly heal one selected ally.",
      damage: 0,
      speed: 0,
      cost: 24,
      state: true,
      heal: {
        amount: 48,
        target: "selected",
      },
    },
    {
      name: "Katsuyu: Immense Network Healing",
      description:
        "Tsunade summons Katsuyu to distribute medical chakra and heal the entire allied team.",
      damage: 0,
      speed: 0,
      cost: 58,
      turnCooldown: 3,
      state: true,
      heal: {
        amount: 32,
        target: "all",
      },
      buff: {
        mana: 12,
      },
    },
    {
      name: "Strength of a Hundred Seal",
      description:
        "Tsunade releases stored chakra from her forehead seal, empowering her body and reinforcing her defenses.",
      damage: 0,
      speed: 0,
      cost: 42,
      turnCooldown: 4,
      state: true,
      buff: {
        defense: 18,
        manaRegen: 10,
      },
    },
    {
      name: "Creation Rebirth",
      description:
        "Tsunade releases the chakra stored in her Strength of a Hundred Seal to regenerate severe injuries.",
      damage: 0,
      speed: 0,
      cost: 68,
      turnCooldown: 5,
      state: true,
      heal: {
        amount: 88,
        target: "self",
      },
    },
  ],
};

export default Tsunade;
