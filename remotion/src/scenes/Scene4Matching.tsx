import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";
import { COLORS } from "../theme";
import { inter, jakarta } from "../fonts";

export const Scene4Matching: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = spring({ frame, fps, config: { damping: 20 } });
  const leftIn = spring({ frame: frame - 10, fps, config: { damping: 18 } });
  const rightIn = spring({ frame: frame - 18, fps, config: { damping: 18 } });
  const lineDraw = interpolate(frame, [40, 75], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const matchPop = spring({ frame: frame - 70, fps, config: { damping: 10, stiffness: 180 } });
  const scoreNum = Math.round(interpolate(frame - 75, [0, 35], [0, 92], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  const candidato = ["Logística", "Excel avançado", "Comunicação", "DISC: I/S"];
  const vaga = ["Operação portuária", "Excel", "Trabalho em equipe", "Perfil colaborador"];

  const Col: React.FC<{ items: string[]; label: string; color: string; side: "L" | "R"; intro: number }> = ({ items, label, color, side, intro }) => (
    <div style={{
      width: 480, opacity: intro, transform: `translateX(${(1 - intro) * (side === "L" ? -60 : 60)}px)`,
    }}>
      <div style={{ fontFamily: inter, fontSize: 16, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color, marginBottom: 16 }}>{label}</div>
      <div style={{ background: COLORS.cream, borderRadius: 24, border: `1px solid ${COLORS.line}`, padding: 28, boxShadow: `0 24px 60px -30px ${color}55` }}>
        {items.map((it, i) => {
          const itemSpring = spring({ frame: frame - (20 + i * 5), fps, config: { damping: 18 } });
          return (
            <div key={i} style={{
              fontFamily: inter, fontSize: 22, color: COLORS.ink, padding: "14px 0",
              borderBottom: i < items.length - 1 ? `1px solid ${COLORS.line}` : "none",
              opacity: itemSpring, transform: `translateY(${(1 - itemSpring) * 12}px)`,
              display: "flex", alignItems: "center", gap: 12,
            }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: color }} />
              {it}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ padding: "100px 120px", justifyContent: "center" }}>
      <div style={{ opacity: head, transform: `translateY(${(1 - head) * 20}px)`, marginBottom: 50 }}>
        <div style={{ fontFamily: inter, fontSize: 18, color: COLORS.laranja, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>
          IA de matching
        </div>
        <div style={{ fontFamily: jakarta, fontSize: 60, fontWeight: 700, color: COLORS.ink, letterSpacing: -2, marginTop: 10 }}>
          Conexões precisas entre talento e vaga.
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 40 }}>
        <Col items={candidato} label="Candidato" color={COLORS.azul} side="L" intro={leftIn} />

        {/* Match line + score */}
        <div style={{ flex: 1, position: "relative", display: "flex", alignItems: "center", justifyContent: "center", height: 280 }}>
          <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
            <line x1="0%" y1="50%" x2="100%" y2="50%" stroke={COLORS.line} strokeWidth="2" strokeDasharray="6 8" />
            <line x1="0%" y1="50%" x2={`${lineDraw * 100}%`} y2="50%" stroke={COLORS.laranja} strokeWidth="4" />
          </svg>
          <div style={{
            transform: `scale(${matchPop})`,
            background: `linear-gradient(135deg, ${COLORS.laranja}, ${COLORS.teal})`,
            color: "white", borderRadius: 999, width: 200, height: 200,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            boxShadow: `0 30px 80px -20px ${COLORS.laranja}88`,
            border: "6px solid white",
          }}>
            <div style={{ fontFamily: jakarta, fontSize: 72, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>{scoreNum}%</div>
            <div style={{ fontFamily: inter, fontSize: 16, fontWeight: 600, opacity: 0.95, marginTop: 4 }}>match</div>
          </div>
        </div>

        <Col items={vaga} label="Vaga" color={COLORS.teal} side="R" intro={rightIn} />
      </div>
    </AbsoluteFill>
  );
};