import React from "react";
import "./PoisonHUD.css";

export default function PoisonHUD({ active = false, total = 0 }) {
  if (!active) return null;
  const value = Math.max(0, Number(total) || 0);
  const fill = Math.min(100, value);
  return (
    <aside className="wild-poison-hud-anchor" aria-live="polite" aria-label={`Total poison damage inflicted: ${value}`}>
      <div className="wild-poison-hud">
        <div className="wild-poison-hud-heading"><span>☠ POISON DAMAGE</span><strong>{value}</strong></div>
        <div className="wild-poison-hud-track" role="img" aria-label={`${value} poison damage inflicted`}><div className="wild-poison-hud-fill" style={{ width: `${fill}%` }} /></div>
        <small className="wild-poison-hud-foot">TOTAL DAMAGE INFLICTED</small>
      </div>
    </aside>
  );
}
