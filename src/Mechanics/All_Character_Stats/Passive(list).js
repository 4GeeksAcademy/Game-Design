// Reusable passive ability library for Wild Cards.
// Import createPassive() into a character stats file and override only the
// values that make that character's version unique.
//
// Example:
// passives: {
//   acidRetaliation: createPassive("corrosive-retaliation", {
//     activeWhile: { sourceAttackId: "character-transformation-id" },
//     poison: { stacks: 1, damagePerStack: 3, durationTurns: 3 },
//   }),
// }

const passiveList = {
  passives: [
    {
      id: "explosive-adrenaline",
      name: "Explosive Adrenaline",
      type: "health-threshold-stat-buff",
      enabled: true,
      description: "Increases attack speed and agility as the fighter's health falls.",
      thresholds: [
        { healthPercent: 70, attackSpeedMultiplier: 1.1, agility: 8 },
        { healthPercent: 45, attackSpeedMultiplier: 1.2, agility: 16 },
        { healthPercent: 20, attackSpeedMultiplier: 2.1, agility: 25 },
      ],
    },
    {
      id: "corrosive-retaliation",
      name: "Corrosive Retaliation",
      type: "reactive-poison",
      enabled: true,
      description: "When attacked, poison the attacker while the configured condition is active.",
      trigger: {
        event: "when-attacked",
        includeBlocked: true,
        includeFailedEvade: true,
      },
      poison: {
        stacks: 1,
        damagePerStack: 3,
        durationTurns: 3,
      },
    },
  ],
};

// Returns an independent passive object so one character's custom values
// never mutate the reusable library or another character's passive.
function createPassive(passiveId, overrides = {}) {
  const template = passiveList.passives.find((passive) => passive.id === passiveId);
  if (!template) {
    throw new Error(`Unknown passive ability: ${passiveId}`);
  }

  return {
    ...template,
    ...overrides,
    trigger: template.trigger || overrides.trigger
      ? { ...(template.trigger ?? {}), ...(overrides.trigger ?? {}) }
      : undefined,
    activeWhile: template.activeWhile || overrides.activeWhile
      ? { ...(template.activeWhile ?? {}), ...(overrides.activeWhile ?? {}) }
      : undefined,
    poison: template.poison || overrides.poison
      ? { ...(template.poison ?? {}), ...(overrides.poison ?? {}) }
      : undefined,
    thresholds: overrides.thresholds
      ? overrides.thresholds.map((stage) => ({ ...stage }))
      : template.thresholds?.map((stage) => ({ ...stage })),
  };
}

export { passiveList, createPassive };
export default passiveList;
