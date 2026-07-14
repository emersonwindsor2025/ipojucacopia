import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
import { COLORS } from "../theme";

export const PersistentBg: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 80) * 40;
  const drift2 = Math.cos(frame / 110) * 60;
  return (
    <AbsoluteFill style={{ background: COLORS.bg, overflow: "hidden" }}>
      {/* warm gradient wash */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(1200px 800px at ${30 + drift}% ${20 + drift2}%, ${COLORS.laranja}22, transparent 60%), radial-gradient(1000px 700px at ${80 - drift}% ${85 + drift2 / 2}%, ${COLORS.azul}1F, transparent 65%)`,
        }}
      />
      {/* subtle grid */}
      <AbsoluteFill style={{ opacity: 0.06 }}>
        <svg width="100%" height="100%">
          <defs>
            <pattern id="g" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke={COLORS.ink} strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#g)" />
        </svg>
      </AbsoluteFill>
      {/* floating accent dots */}
      {[...Array(6)].map((_, i) => {
        const t = frame / (60 + i * 15);
        const x = 200 + i * 280 + Math.sin(t) * 80;
        const y = 150 + (i % 2) * 700 + Math.cos(t) * 60;
        const op = interpolate(Math.sin(t * 1.3), [-1, 1], [0.15, 0.45]);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 14,
              height: 14,
              borderRadius: 999,
              background: i % 3 === 0 ? COLORS.laranja : i % 3 === 1 ? COLORS.teal : COLORS.azul,
              opacity: op,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};