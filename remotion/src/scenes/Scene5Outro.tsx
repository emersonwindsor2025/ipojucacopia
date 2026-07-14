import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";
import { COLORS } from "../theme";
import { inter, jakarta } from "../fonts";

export const Scene5Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t1 = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
  const t2 = spring({ frame: frame - 14, fps, config: { damping: 18 } });
  const t3 = spring({ frame: frame - 28, fps, config: { damping: 20 } });
  const lineW = interpolate(frame, [30, 70], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 160px", textAlign: "center" }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 20,
        opacity: t1, transform: `scale(${0.85 + t1 * 0.15})`,
      }}>
        <div style={{
          width: 72, height: 72, borderRadius: 18,
          background: `linear-gradient(135deg, ${COLORS.azul}, ${COLORS.teal})`,
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: `0 16px 40px -10px ${COLORS.azul}88`,
        }}>
          <span style={{ fontFamily: jakarta, color: "white", fontSize: 40, fontWeight: 800 }}>H</span>
        </div>
        <div style={{ fontFamily: jakarta, fontSize: 56, fontWeight: 800, color: COLORS.ink, letterSpacing: -2 }}>
          HUB<span style={{ color: COLORS.laranja }}>Conecta</span>
        </div>
      </div>

      <div style={{
        fontFamily: jakarta, fontSize: 110, fontWeight: 800, color: COLORS.ink, letterSpacing: -4, lineHeight: 1.05, marginTop: 48,
        opacity: t2, transform: `translateY(${(1 - t2) * 30}px)`,
      }}>
        Comece sua <span style={{ color: COLORS.azul }}>jornada</span>.
      </div>

      <div style={{
        height: 3, background: COLORS.laranja, marginTop: 36, borderRadius: 2,
        width: `${lineW * 240}px`,
      }} />

      <div style={{
        fontFamily: inter, fontSize: 26, color: COLORS.mute, marginTop: 32, maxWidth: 900, fontWeight: 500,
        opacity: t3, transform: `translateY(${(1 - t3) * 20}px)`,
      }}>
        Acesse a Central de Treinamento e descubra como usar a plataforma no seu perfil.
      </div>
    </AbsoluteFill>
  );
};