# Wild Cards — Passive Ability Index

This document tracks passive abilities configured on playable character definitions. It is intended as the central checklist when adding or changing character passives.

## Current passives

| Character | Passive | Activation / trigger | Effect | Source file |
|---|---|---|---|---|
| Katsuki Bakugo | **Explosive Adrenaline** | Always available; stages activate as his health falls below configured thresholds. | Increases attack speed and agility at the highest qualifying health threshold. | [BakugoStats.js](src/Mechanics/All_Character_Stats/BakugoStats.js) |
| Mina Ashido | **Acidman: Corrosive Contact** | Only while the **Acidman** transformation modifier is active. Triggers when an opponent's attack connects or is blocked; a successful evade avoids contact. | Applies 1 poison stack to the attacker, dealing **3 damage on its next poison tick**. | [Mina_AshidoStats.js](src/Mechanics/All_Character_Stats/Mina_AshidoStats.js) |

## Implementation notes

- Character-specific passive configuration lives in each character's stats file under `passives`.
- Transformation-bound passives use `activeWhile.sourceAttackId` so they cannot activate before the matching transformation is active.
- Reactive passives use `trigger.event: "when-attacked"`. The shared combat resolver applies their effects in both direct/block resolution and failed-evade resolution.
- Passive retaliation stacks are returned separately as `passivePoisonApplied`, keeping them distinct from poison applied by the attack itself.
- When a new passive is added, update this index in the same change and verify player, CPU, team, and local battle paths that use the shared combat resolver.

## Audit scope

The character-stat directory currently contains the following fighter definitions: Bakugo, Chad, Goku, Hinata, Ichigo, Kempachi, Kirishima, Luffy, Mina Ashido, Naruto, Ochaco, Picolo, Rock Lee, Shizune, TenTen, Toga, Tsunade, Usopp, and Yoruichi. A repository search for the `passives` configuration found Bakugo as the existing passive before Mina's addition; the two entries above are the configured passives identified in that audit.
