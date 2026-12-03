import React from "react";
import "./PoisonHUD.css";

export default function PoisonHUD({ fighter }) {
  const stacks = Array.isArray(fighter?.activePoisonStacks) ? fighter.activePoisonStacks : [];
  const total = stacks.reduce((sum, stack) => sum + Math.max(0, Number(stack.damage) || 0), 0);
  if (!fighter || total <= 0) return null;
  const maximum = Math.max(1, Number(fighter.maximumHealth) || Number(fighter.health) || 1);
  const fill = Math.max(0, Math.min(100, (total / maximum) * 100));
  return (
    <div className="wild-poison-card-meter" role="status" aria-label={`${fighter.name} will take ${total} poison damage at the end of this round`}>
      <div className="wild-poison-card-heading"><span>☠ POISON · ROUND END</span><strong>{total} DMG</strong></div>
      <div className="wild-poison-card-track"><div className="wild-poison-card-fill" style={{ width: `${fill}%` }} /></div>
      <small>{total} DAMAGE WILL BE INFLICTED</small>
    </div>
  );
}
