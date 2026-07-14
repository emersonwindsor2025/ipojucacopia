import React from "react";
import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate } from "remotion";
import { COLORS } from "../theme";
import { inter, jakarta } from "../fonts";

export const Scene1Hero: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoScale = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const logoOp = interpolate(frame, [0, 18], [0, 1], { extrapolateRight: "clamp" });

  const t1 = spring({ frame: frame - 18, fps, config: { damping: 18 } });
  const t2 = spring({ frame: frame - 32, fps, config: { damping: 18 } });
  const t3 = spring({ frame: frame - 46, fps, config: { damping: 18 } });

  const lineW = interpolate(frame, [30, 60], [0, 520], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "center", padding: "0 160px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28, opacity: logoOp, transform: `scale(${0.7 + logoScale * 0.3})`, transformOrigin: "left center" }}>
        <div style={{
          width: 96, height: 96, borderRadius: 24,
          background: `linear-gradient(135deg, ${COLORS.azul}, ${COLORS.teal})`,
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: `0 20px 60px -20px ${COLORS.azul}88`,
        }}>
          <span style={{ fontFamily: jakarta, color: "white", fontSize: 52, fontWeight: 800, letterSpacing: -2 }}>H</span>
        </div>
        <div>
          <div style={{ fontFamily: jakarta, fontSize: 72, fontWeight: 800, color: COLORS.ink, letterSpacing: -2, lineHeight: 1 }}>
            HUB<span style={{ color: COLORS.laranja }}>Conecta</span>
          </div>
          <div style={{ fontFamily: inter, fontSize: 22, color: COLORS.mute, marginTop: 6, fontWeight: 500 }}>
            Prefeitura de Ipojuca · Desenvolvimento Econômico
          </div>
        </div>
      </div>

      <div style={{ height: 3, width: lineW, background: COLORS.laranja, marginTop: 56, borderRadius: 2 }} />

      <div style={{ marginTop: 48, fontFamily: jakarta, fontSize: 124, lineHeight: 1.02, fontWeight: 800, color: COLORS.ink, letterSpacing: -4 }}>
        <div style={{ opacity: t1, transform: `translateY(${(1 - t1) * 40}px)` }}>Talento que</div>
        <div style={{ opacity: t2, transform: `translateY(${(1 - t2) * 40}px)`, color: COLORS.azul }}>encontra</div>
        <div style={{ opacity: t3, transform: `translateY(${(1 - t3) * 40}px)` }}>oportunidade.</div>
      </div>
    </AbsoluteFill>
  );
};