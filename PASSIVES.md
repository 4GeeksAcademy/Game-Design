# Wild Cards — Reusable Passive Ability Library

The reusable passive templates live in **[Passive(list).js](src/Mechanics/All_Character_Stats/Passive%28list%29.js)**, alongside the character stat files. This works like `Attack(list).js`: define a passive once, then import and reuse it from any character configuration.

## Available templates

| Template ID | Type | What it does |
|---|---|---|
| `explosive-adrenaline` | Health-threshold stat buff | Selects the highest qualifying health threshold and applies its configured attack-speed and agility bonuses. Currently used by Bakugo. |
| `corrosive-retaliation` | Reactive poison | Poisons an attacker when the character is attacked, subject to optional transformation and block/evade conditions. Currently used by Mina's Acidman. |

## Reuse a passive

Import the factory in a character stats file:

```js
import { createPassive } from "./Passive(list).js";

const character = {
  // ...
  passives: {
    myPassive: createPassive("corrosive-retaliation", {
      name: "My Character's Poison Armor",
      activeWhile: { sourceAttackId: "my-transformation-id" },
      poison: {
        stacks: 1,
        damagePerStack: 5,
        durationTurns: 4,
      },
    }),
  },
};
```

The factory returns a fresh object, so character-specific overrides do not mutate the shared template.

## Acidman configuration

Mina uses the shared `corrosive-retaliation` template with these overrides:

- `activeWhile.sourceAttackId`: `mina-acidman`
- `poison.stacks`: `1`
- `poison.damagePerStack`: `3`
- `poison.durationTurns`: `3`

That means each successful retaliation adds one poison stack. Each stack deals 3 damage at the start of the opponent's turn for 3 affected turns, then expires. Multiple stacks tick independently. A successful evade avoids contact; blocking or failing to evade still triggers the passive.

## Adding another passive

1. Add a reusable template to `Passive(list).js` with a unique `id` and a clear `type`.
2. If it uses a new trigger/effect type, implement that behavior in the shared combat or modifier system.
3. Reuse it in the character's stats file with `createPassive("template-id", overrides)`.
4. Update this document with the template ID, behavior, and characters using it.
